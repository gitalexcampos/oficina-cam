//! The legacy writer uses one independent raw LZ4 block per payload.
//! Check the entire back-reference stream before allocating its declared size.
use super::{Error, Result};
use crate::imports::{decode_base64, encode_base64};
use serde_json::{json, Value};

const CODEC: &str = "lz4-crc32-v1";
const TABLE: [u32; 256] = {
    let mut array = [0; 256];
    let mut i = 0;
    while i < 256 {
        let mut crc = i as u32;
        let mut bit = 0;
        while bit < 8 {
            crc = (crc >> 1) ^ if crc & 1 == 0 { 0 } else { 0xedb88320 };
            bit += 1;
        }
        array[i] = crc;
        i += 1;
    }
    array
};

fn checksum(bytes: &[u8]) -> u32 {
    !bytes.iter().fold(u32::MAX, |crc, b| {
        (crc >> 8) ^ TABLE[(crc as u8 ^ b) as usize]
    })
}

pub(super) fn outer(p: &Value) -> Result<u32> {
    let text = format!(
        "{CODEC}|{}|{}|{}",
        p["bytes"],
        p["crc32"],
        p["data"].as_str().ok_or(Error::Packed)?
    );
    Ok(checksum(text.as_bytes()))
}

fn length(input: &mut &[u8], start: u8) -> Result<usize> {
    let mut n = start as usize;
    if start == 15 {
        loop {
            let (next, rest) = input.split_first().ok_or(Error::Packed)?;
            *input = rest;
            n = n.checked_add(*next as usize).ok_or(Error::Packed)?;
            if *next < 255 {
                break;
            }
        }
    }
    Ok(n)
}

fn run(mut block: &[u8], size: usize, mut output: Option<&mut Vec<u8>>) -> Result<()> {
    let mut written = 0;
    while let Some((&token, rest)) = block.split_first() {
        block = rest;
        let literals = length(&mut block, token >> 4)?;
        if literals > size - written || literals > block.len() {
            return Err(Error::Packed);
        }
        if let Some(out) = output.as_mut() {
            out.extend_from_slice(&block[..literals]);
        }
        written += literals;
        block = &block[literals..];
        if block.is_empty() {
            return if written == size && token & 15 == 0 && (written == literals || literals >= 5) {
                Ok(())
            } else {
                Err(Error::Packed)
            };
        }
        if block.len() < 2 || size - written < 12 {
            return Err(Error::Packed);
        }
        let distance = u16::from_le_bytes([block[0], block[1]]) as usize;
        block = &block[2..];
        let count = length(&mut block, token & 15)?
            .checked_add(4)
            .ok_or(Error::Packed)?;
        if distance == 0 || distance > written || count > size - written - 5 {
            return Err(Error::Packed);
        }
        if let Some(out) = output.as_mut() {
            for i in written..written + count {
                let b = out[i - distance];
                out.push(b);
            }
        }
        written += count;
    }
    Err(Error::Packed)
}

pub(super) fn declared(p: &Value) -> Result<usize> {
    if p["codec"] != CODEC || !matches!(p["crc32"].as_u64(), Some(0..=4294967295)) {
        return Err(Error::Packed);
    }
    p["bytes"]
        .as_u64()
        .filter(|n| (1..=super::MAX as u64).contains(n))
        .map(|n| n as usize)
        .ok_or(Error::Packed)
}

pub(super) fn unpack(p: &Value) -> Result<Value> {
    let size = declared(p)?;
    let text = p["data"].as_str().ok_or(Error::Packed)?;
    let block = decode_base64(text).ok_or(Error::Packed)?;
    if block.len() > size + size / 255 + 16
        || size.div_ceil(255) > block.len()
        || encode_base64(&block) != text
    {
        return Err(Error::Packed);
    }
    run(&block, size, None)?;
    let mut output = Vec::with_capacity(size);
    run(&block, size, Some(&mut output))?;
    if p["crc32"] != checksum(&output) {
        return Err(Error::Packed);
    }
    serde_json::from_slice(&output).map_err(|_| Error::Packed)
}

fn extra(dst: &mut Vec<u8>, length: usize) {
    if length >= 15 {
        let n = length - 15;
        dst.extend(std::iter::repeat_n(255, n / 255));
        dst.push((n % 255) as u8);
    }
}

fn literals(dst: &mut Vec<u8>, bytes: &[u8], count: usize) {
    dst.push(((bytes.len().min(15) << 4) | count.min(15)) as u8);
    extra(dst, bytes.len());
    dst.extend_from_slice(bytes);
}

fn compress(input: &[u8]) -> Vec<u8> {
    let mut output = Vec::new();
    // Called only for JSON strings at least 4096 UTF-16 units long.
    let mut last = vec![usize::MAX; 65536];
    let bucket = |index: usize| {
        let word = u32::from_le_bytes(input[index..index + 4].try_into().unwrap());
        (word.wrapping_mul(0x9e3779b1) >> 16) as usize
    };
    let mut anchor = 0;
    let mut cursor = 0;
    while cursor + 12 <= input.len() {
        let at = std::mem::replace(&mut last[bucket(cursor)], cursor);
        if at == usize::MAX || cursor - at > 65535 || input[at..at + 4] != input[cursor..cursor + 4]
        {
            cursor += 1;
            continue;
        }
        let distance = cursor - at;
        let mut end = cursor + 4;
        while end < input.len() - 5 && input[end] == input[end - distance] {
            end += 1;
        }
        let count = end - cursor - 4;
        literals(&mut output, &input[anchor..cursor], count);
        output.extend_from_slice(&(distance as u16).to_le_bytes());
        extra(&mut output, count);
        last[bucket(end - 2)] = end - 2;
        cursor = end;
        anchor = end;
    }
    literals(&mut output, &input[anchor..], 0);
    output
}

pub(super) fn pack(text: &str) -> Option<Value> {
    if text.len() < 4096 || text.encode_utf16().count() < 4096 {
        return None;
    }
    let input = text.as_bytes();
    let data = encode_base64(&compress(input));
    (data.len() + 160 < input.len()).then(|| {
        json!({
            "codec":CODEC, "bytes":input.len(), "crc32":checksum(input), "data":data
        })
    })
}

//! Signed integers of 576 bits. An overflow is never truncated: it returns
//! None and the caller refuses the request.
use std::cmp::Ordering;

const WORDS: usize = 9;

#[derive(Clone, Copy, Debug)]
pub(super) struct Wide {
    negative: bool,
    words: [u64; WORDS],
}

impl Wide {
    pub fn from(v: i128) -> Self {
        let a = v.unsigned_abs();
        let mut words = [0; WORDS];
        words[0] = a as u64;
        words[1] = (a >> 64) as u64;
        Self {
            negative: v < 0,
            words,
        }
    }

    pub fn product(a: i128, b: i128) -> Option<Self> {
        Self::from(a).mul(Self::from(b))
    }

    pub fn negated(mut self) -> Self {
        self.negative = !self.negative;
        self
    }

    pub fn is_negative(&self) -> bool {
        self.negative && self.words != [0; WORDS]
    }

    fn magnitude(&self, other: &Self) -> Ordering {
        self.words.iter().rev().cmp(other.words.iter().rev())
    }

    pub fn exceeds(self, other: Self) -> Option<bool> {
        let d = self.add(other.negated())?;
        Some(!d.negative && d.words != [0; WORDS])
    }

    pub fn add(self, other: Self) -> Option<Self> {
        let mut words = [0; WORDS];
        if self.negative == other.negative {
            let mut carry = 0_u128;
            for i in 0..WORDS {
                carry += u128::from(self.words[i]) + u128::from(other.words[i]);
                words[i] = carry as u64;
                carry >>= 64;
            }
            return (carry == 0).then_some(Self {
                negative: self.negative,
                words,
            });
        }
        let (a, b) = if self.magnitude(&other).is_lt() {
            (other, self)
        } else {
            (self, other)
        };
        let mut borrow = false;
        for i in 0..WORDS {
            let (x, p) = a.words[i].overflowing_sub(b.words[i]);
            let (y, q) = x.overflowing_sub(u64::from(borrow));
            words[i] = y;
            borrow = p || q;
        }
        Some(Self {
            negative: a.negative,
            words,
        })
    }

    pub fn mul(self, other: Self) -> Option<Self> {
        let mut out = [0_u64; 2 * WORDS];
        for i in 0..WORDS {
            if self.words[i] == 0 {
                continue;
            }
            let mut carry = 0_u128;
            for j in 0..WORDS {
                let term = u128::from(self.words[i]) * u128::from(other.words[j]);
                carry += u128::from(out[i + j]) + term;
                out[i + j] = carry as u64;
                carry >>= 64;
            }
            out[i + WORDS] = carry as u64;
        }
        let (low, high) = out.split_at(WORDS);
        if high.iter().any(|&w| w != 0) {
            return None;
        }
        Some(Self {
            negative: self.negative != other.negative,
            words: low.try_into().ok()?,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn signs_carries_and_overflow() {
        let big = Wide::product(i128::MAX, i128::MAX).unwrap();
        let more = big.add(Wide::from(1)).unwrap();
        assert_eq!(more.exceeds(big), Some(true));
        assert_eq!(big.exceeds(more), Some(false));
        assert_eq!(big.exceeds(big), Some(false));
        assert!(!big.add(big.negated()).unwrap().is_negative());
        assert!(big.negated().is_negative());
        let square = big.mul(big).unwrap();
        assert!(square.mul(big).is_none());
        let small = Wide::product(-3, 7).unwrap();
        assert_eq!(Wide::from(-20).exceeds(small), Some(true));
        assert_eq!(Wide::from(-21).exceeds(small), Some(false));
    }
}

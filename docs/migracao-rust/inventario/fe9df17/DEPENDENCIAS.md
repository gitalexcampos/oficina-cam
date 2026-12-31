# #131 · Dependências da bancada Rust do editor de Faceamento

[Referência do produto](https://github.com/gitalexcampos/oficina-cam/tree/fe9df17bdc9875d3366f924650b79fb10d4da0c5) · [Alvos e bloqueios](ALVOS.md) · [Provas de componente](NATIVO.md) · [Campo de diâmetro](VALIDADE-F0.md)

**Escopo experimental.** A referência funcional é a main congelada. O manifesto, o lockfile e as provas Rust pertencem à experimental. Nenhuma dependência do aplicativo distribuído foi retirada neste corte. A aprovação técnica ou jurídica para distribuir continua pendente. Esta auditoria consultou somente metadados, fontes e evidências locais já existentes, sem download, compilação ou execução da bancada.

## Corte verificável

- Cargo 1.101.0. SHA-256 dos bytes locais de `native/ui/Cargo.toml` `ffa5fa792971e128cb0a2cd88357ef35c127049c640ba9b63bc18b3d96732506` e de `native/ui/Cargo.lock` `3df25ad8f9040161ea7a490fca63820f1c77ffe59eddaa6afab0cfbeb24f7de3`. Atenção às conversões LF/CRLF ao comparar o checkout.
- D corresponde a `x86_64-pc-windows-msvc`, teste `native/ui/tests/tool.rs`. W corresponde a `wasm32-unknown-unknown`, exemplo `native/ui/examples/tool_web.rs` em `cdylib`. Incluídas as arestas de desenvolvimento, compilação e macros do host necessárias à análise das bancadas. Sem `--all-features`. A presença no grafo não mede incorporação no executável.
- 285 entradas no lockfile. D tem 142 e W tem 122. São 102 comuns, 40 exclusivas de D e 20 exclusivas de W, total de 162 pares nome/versão. Incluem dois locais MIT e 160 externos. As outras 123 entradas do lockfile ficam fora deste recorte. Com apenas `normal,build`, D tem 63 e W tem 69, com 62 comuns. Esse recorte da biblioteca também contém dependências de compilação.
- Para cada externo, a licença de Cargo coincide com `[package].license` no manifesto local do registro e o SHA-256 do arquivo `.crate` em cache coincide com o checksum do lockfile, 160 de 160 em ambos. Isso comprova a correspondência do arquivo com o lock, sem atestar o fornecedor, a segurança, a licença de cada arquivo interno ou o conteúdo de uma futura distribuição.

Reproduzir na raiz com o registro isolado disponível e `CARGO_HOME` em `artifacts/cargo`. Para a coluna Base, repetir trocando `normal,build,dev` por `normal,build`.

```text
cargo tree --frozen --manifest-path native/ui/Cargo.toml --target x86_64-pc-windows-msvc --edges normal,build,dev --prefix none --format "{p}|{l}|{f}"
cargo tree --frozen --manifest-path native/ui/Cargo.toml --target wasm32-unknown-unknown --edges normal,build,dev --prefix none --format "{p}|{l}|{f}"
```

Agrupar por nome e versão, mantendo combinações distintas de features por alvo. Conferir `registry/src/<registro>/<nome>-<versão>/Cargo.toml` e `registry/cache/<registro>/<nome>-<versão>.crate`. Os pacotes locais usam `native/Cargo.toml`, `native/ui/Cargo.toml` e `LICENSE` do projeto. Em caso de divergência de manifesto, fonte, recurso ou hash, reabrir a linha e suspender a incorporação afetada até reconciliar.

## Decisão técnica por uso

| Componente selecionado | Papel no porte e limite | Maturidade, risco e confirmação necessária |
|---|---|---|
| `oficina-ui` e `oficina-parity` 0.1.0 | Biblioteca interna e controles compartilhados. Reproduzem dois campos da ferramenta e parte das regras da main. | Experimentais, com `publish = false`. Validar o fluxo desde a edição até reabrir a cópia e recalcular, inclusive os estados inválidos, as saídas geométricas e o NC. |
| `egui`, `epaint`, `ecolor`, `emath` 0.38.1 | Widgets e desenho no lugar do HTML/CSS de dois campos na bancada. `egui` tem `default = []`. Não foi ativado `default_fonts`. | Família pré-1.0, dependência direta fixada, egui exige Rust 1.95. A tipografia, acessibilidade e equivalência de entrada continuam abertas. A resolução de AccessKit não comprova suporte do leitor de tela. |
| `egui_kittest` 0.38.1 e `image` 0.25.10 | Teste Windows fora da tela e leitura/comparação de PNG. A referência real continua vindo da aplicação web. `image` também entra por eframe em W. | Instrumentação de desenvolvimento. Não há prova de janela nativa, teclado físico, IME ou eventos do sistema por eventos injetados. |
| `eframe` 0.38.1 e `egui-wgpu` 0.38.1 | Host de canvas WebAssembly na bancada W e integração gráfica nas duas. Eframe está em dev somente em W, sem defaults, com `wgpu`. | Pré-1.0. Não se adotou host desktop de distribuição nem se substituiu Tauri ou a PWA. Validar retomada, foco, armazenamento e permissões em cada host. |
| `wgpu` 30.0.2, core, HAL e tipos | Renderizam a bancada. A cena, os percursos e a simulação da main ainda exigem equivalência própria. | Versão principal fixada pelo lock. Backend listado como feature não comprova backend em execução. Ver WEB-G01 a G05. Medir a mesma peça e detalhe sem extrapolar desempenho de dois campos. |
| `wasm-bindgen` 0.2.131, `wasm-bindgen-futures` 0.4.81, `js-sys` e `web-sys` 0.3.108 | Ponte JS, inicialização assíncrona e canvas no exemplo. A biblioteca W já alcança wasm-bindgen por egui → ahash → getrandom. | Família pré-1.0 vinculada ao gerador. Validar o par JS/Wasm exato, API indisponível e atualização interrompida. O bootstrap não substitui cache offline, serviços do browser ou persistência. |

## Licenças e pontos em aberto

1. **Textos e avisos.** 147 pacotes externos têm arquivo de licença no topo e 13 exigem busca adicional do texto e dos avisos na versão original. São accesskit, accesskit_consumer, ecolor, eframe, egui, egui_kittest, egui-wgpu, emath, epaint, gl_generator, khronos_api, profiling e spirv. A licença declarada foi verificada em todos. Antes de distribuir, conferir textos, cabeçalhos e terceiros incorporados, atribuições e avisos aplicáveis a cada pacote e ativo do artefato final. Incluir `cfg_aliases/NOTICES.md` na revisão, pois menciona código de `tectonic_cfg_support`. Nenhuma autorização sobre fontes decorre da licença MIT do aplicativo.
2. **Alternativas e obrigações cumulativas.** Registrar explicitamente a opção adotada onde houver OR. Para `self_cell` 1.3.0, há a opção Apache-2.0 além de GPL-2.0-only, com ambos os textos no pacote. Proposta para revisão, adotar Apache-2.0 e verificar avisos, atribuições e marcação de alterações aplicáveis. Conservar as grafias antigas com barra na tabela e confirmar a escolha pelos dois textos. Em `unicode-ident` e `unicode-properties`, Unicode-3.0 soma-se à escolha MIT/Apache. Conferir também os quatro pacotes exclusivamente Unicode-3.0, os avisos MIT, ISC, BSD, Zlib e as demais alternativas.
3. **Fontes.** O teste D lê `segoeui.ttf` instalado no Windows. O coletor W injeta os mesmos bytes em uma rota interceptada de teste, com perfil isolado. Ambos configuram `FontDefinitions::empty()` e uma família local. Não colocar o arquivo em repositório, pacote, cache da PWA ou servidor sem direito de redistribuição e incorporação comprovado. Registrar licenças e disponibilidade por SO, pesos e glifos. Uma fonte alternativa ou queda para outra família requer nova comparação de métricas, recortes e estados e aval de Alex para alteração perceptível.
4. **Gerador separado.** A CLI Windows x64 de wasm-bindgen 0.2.131 está fora do lock da UI. O arquivo local `wasm-bindgen-0.2.131-x86_64-pc-windows-msvc.tar.gz` tem SHA-256 `35616827d8492f35aaca103a83ef0fe8a8f6b09b0f3996b892a79b80e5aebae2`. O executável presente é idêntico ao membro do arquivo, SHA-256 `b2c87dedda65a7519a552b51fe3b95a0c67622acf90f2fb20a6c4402a7239d77`. O README do arquivo oferece MIT ou Apache-2.0 e contém os dois textos. Falta verificar independentemente proveniência, dependências internas da ferramenta e avisos do código gerado. Manter CLI e crate na mesma versão exata, registrar o hash do par gerado e revisar qualquer mudança em conjunto. Não incluir a CLI na distribuição do aplicativo por inferência.
5. **Fora do grafo.** Reavaliar bibliotecas do sistema, drivers, runtimes, ferramentas de coleta, ativos, shaders e artefatos incorporados por terceiros conforme o empacotamento efetivo. Sem análise de vulnerabilidades por esta leitura. Se surgir risco crítico, registrar, escalar e bloquear a entrega atingida, mantendo o restante independente.

## Provas e retorno

- Campo `UI-609C20AA0ED1`, pt-BR, mm. A [prova Windows](NATIVO.md) registra edição, Tab e caixas em três tamanhos. O controle de 0,5 px geométrico não aprova os 1.467 pixels diferentes no recorte clássico e 1.541 em cada recorte tablet daquele corte. Repetir a prova após qualquer mudança de fonte, crate, shader ou backend, sem relaxar o critério.
- Corte local de `tests/parity/web-editor.cjs`, `artifacts/131/web-editor/initial-report.json` (SHA-256 `7fbc5e1db646f67907a9cfec7c6fea84f5916c788483aa5ed16b057a51155fe6`), Edge 159.0.4402.78, JS `2229e533d1f73b98a4d0aeb7f1e368d6544ba714a78aa6359e68d44afb1b9ff0`, Wasm `f29e444c636564da6b5ac12033f4f2c1b7714e4c2a06166bc3045885583a9225`. Os hashes dos dois artefatos e das capturas de êxito foram conferidos antes da rodada seguinte. Os arquivos de mesmo nome foram reutilizados e agora representam a rodada final. Em 1440×900, 1024×768 e 768×1024, 9/12 execuções passaram. O valor 6,5 e Tab para cortes foram registrados via BrowserWebGpu em auto e Gl com API ausente ou adaptador nulo simulados. Nos três tamanhos, recusar `requestDevice` por injeção impediu iniciar este corte. Trata-se de falha da bancada sob condição controlada. A aplicação distribuída ficou fora desse teste.
- Corte seguinte, mesmo manifesto e lock, `artifacts/131/web-editor/report.json` (SHA-256 `6275a266fba6c7ad7c61fae08552d5ec90696d28c0d45c9802580963d244be02`), JS `88e079de3992d7de4d30642344dff5ec8ff49f7b2af948e8ac43491e99a7d079` e Wasm `923decea03b5eb96fe72d426432afd66f412c79e63e5842ee736fc5a62c66101`. Conferidos os dois artefatos e os hashes das 12 capturas. **12/12** no mesmo Edge e tamanhos. Na recusa injetada, o bootstrap do coletor criou um canvas novo e o exemplo solicitou apenas GL na segunda tentativa de inicialização. Os três casos passaram com backend Gl, 6,5, Vc 306.305283725 e foco em cortes. WEB-G02 continua aberto para os demais casos, inclusive falha durante edição. Nenhuma conclusão sobre cena 3D, WebGL1 ou PWA.
- A feature `unsafe-eval` de js-sys aparece em W. Verificar a política de conteúdo efetiva e o código gerado em cada troca, sem relaxar a CSP da main. O nome da feature por si só não demonstra uma chamada dinâmica.
- Permanecem pendentes o ambiente completo, igualdade visual e funcional, navegação assistiva, toque/caneta físicos, PWA Android/iPad, perda de dispositivo, GL1 quando aplicável, instalação e retorno offline, permissões e recuperação de projetos. Não inferir aceitação de uma entrega por esta matriz.
- Para cada troca futura, anexar ID, motivo de equivalência, componente anterior e novo, versões, origem, licença e avisos, features, alvos, hashes dos artefatos, riscos e provas antes/depois. Repetir apenas os fluxos diretamente afetados e seus testes de regressão. Em divergência, isolar o componente e restaurar em conjunto o manifesto, lock, toolchain, JS, Wasm, ativos e cache da última combinação validada. Manter a edição atual disponível e preservar os dados. Sem promoção com diferença não aprovada, licença sem resolução ou risco crítico pendente.

## Matriz de resolução por versão

Base indica os alvos em que o par também aparece sem dependências dev. D e W trazem as features do ensaio com dev. **–** indica ausência, **∅** pacote presente sem feature nomeada. Em `log`, a barra separa conjuntos de features observados. Arquivo indica presença de texto na raiz do pacote, pendente indica texto ainda a localizar e raiz remete ao LICENSE do projeto. A tabela mantém os identificadores declarados literalmente.

| Pacote | Versão | Licença declarada | Base | D | W | Aviso |
|---|---|---|---|---|---|---|
| `accesskit` | 0.25.2 | MIT OR Apache-2.0 | DW | ∅ | ∅ | pendente |
| `accesskit_consumer` | 0.39.3 | MIT OR Apache-2.0 | – | ∅ | – | pendente |
| `adler2` | 2.0.1 | 0BSD OR MIT OR Apache-2.0 | – | ∅ | ∅ | arquivo |
| `ahash` | 0.8.17 | MIT OR Apache-2.0 | DW | no-rng, std | no-rng, std | arquivo |
| `allocator-api2` | 0.2.22 | MIT OR Apache-2.0 | – | alloc | – | arquivo |
| `arrayvec` | 0.7.9 | MIT OR Apache-2.0 | DW | ∅ | ∅ | arquivo |
| `ash` | 0.38.0+1.3.281 | MIT OR Apache-2.0 | – | debug, default, libloading, loaded, std | – | arquivo |
| `autocfg` | 1.5.2 | Apache-2.0 OR MIT | DW | ∅ | ∅ | arquivo |
| `bit-set` | 0.10.0 | Apache-2.0 OR MIT | – | ∅ | ∅ | arquivo |
| `bit-vec` | 0.9.1 | Apache-2.0 OR MIT | – | ∅ | ∅ | arquivo |
| `bitflags` | 2.13.3 | MIT OR Apache-2.0 | DW | ∅ | ∅ | arquivo |
| `bumpalo` | 3.20.4 | MIT OR Apache-2.0 | W | – | default | arquivo |
| `bytemuck` | 1.25.2 | Zlib OR Apache-2.0 OR MIT | DW | bytemuck_derive, derive, extern_crate_alloc, min_const_generics | bytemuck_derive, derive, extern_crate_alloc, min_const_generics | arquivo |
| `bytemuck_derive` | 1.12.1 | Zlib OR Apache-2.0 OR MIT | DW | ∅ | ∅ | arquivo |
| `byteorder-lite` | 0.1.0 | Unlicense OR MIT | – | default, std | default, std | arquivo |
| `cfg_aliases` | 0.2.2 | MIT | – | ∅ | ∅ | NOTICES.md + texto |
| `cfg-if` | 1.0.5 | MIT OR Apache-2.0 | DW | ∅ | ∅ | arquivo |
| `codespan-reporting` | 0.13.1 | Apache-2.0 | – | ∅ | ∅ | arquivo |
| `color` | 0.3.3 | Apache-2.0 OR MIT | DW | bytemuck, std | bytemuck, std | arquivo |
| `crc32fast` | 1.5.6 | MIT OR Apache-2.0 | – | default, std | default, std | arquivo |
| `document-features` | 0.2.12 | MIT OR Apache-2.0 | – | default | default | arquivo |
| `ecolor` | 0.38.1 | MIT OR Apache-2.0 | DW | bytemuck | bytemuck | pendente |
| `eframe` | 0.38.1 | MIT OR Apache-2.0 | – | – | wgpu, wgpu_no_default_features | pendente |
| `egui` | 0.38.1 | MIT OR Apache-2.0 | DW | default | bytemuck, default, web_file | pendente |
| `egui_kittest` | 0.38.1 | MIT OR Apache-2.0 | – | wgpu | – | pendente |
| `egui-wgpu` | 0.38.1 | MIT OR Apache-2.0 | – | ∅ | capture, default, fragile-send-sync-non-atomic-wasm, macos-window-resize-jitter-fix | pendente |
| `either` | 1.19.0 | MIT OR Apache-2.0 | DW | std, use_std | std, use_std | arquivo |
| `emath` | 0.38.1 | MIT OR Apache-2.0 | DW | bytemuck | bytemuck | pendente |
| `epaint` | 0.38.1 | MIT OR Apache-2.0 | DW | bytemuck | bytemuck | pendente |
| `equivalent` | 1.0.3 | Apache-2.0 OR MIT | – | ∅ | ∅ | arquivo |
| `euclid` | 0.22.14 | MIT OR Apache-2.0 | DW | ∅ | ∅ | arquivo |
| `fdeflate` | 0.3.7 | MIT OR Apache-2.0 | – | ∅ | ∅ | arquivo |
| `fearless_simd` | 1.4.0 | Apache-2.0 OR MIT | DW | std | std | arquivo |
| `fearless_simd_macros` | 0.1.0 | Apache-2.0 OR MIT | DW | ∅ | ∅ | arquivo |
| `flate2` | 1.2.0 | MIT OR Apache-2.0 | – | any_impl, default, miniz_oxide, runtime_detection, rust_backend | any_impl, default, miniz_oxide, runtime_detection, rust_backend | arquivo |
| `foldhash` | 0.2.0 | Zlib | DW | ∅ | ∅ | arquivo |
| `font-types` | 0.12.7 | MIT OR Apache-2.0 | DW | bytemuck, std | bytemuck, std | arquivo |
| `futures-core` | 0.3.34 | MIT OR Apache-2.0 | – | – | alloc, std | arquivo |
| `futures-task` | 0.3.34 | MIT OR Apache-2.0 | – | – | alloc, std | arquivo |
| `futures-util` | 0.3.34 | MIT OR Apache-2.0 | – | – | alloc, slab, std | arquivo |
| `getrandom` | 0.4.4 | MIT OR Apache-2.0 | W | – | wasm_js | arquivo |
| `gl_generator` | 0.14.0 | Apache-2.0 | – | ∅ | – | pendente |
| `glow` | 0.17.0 | MIT OR Apache-2.0 OR Zlib | – | ∅ | ∅ | arquivo |
| `glutin_wgl_sys` | 0.6.1 | Apache-2.0 | – | ∅ | – | arquivo |
| `gpu-allocator` | 0.28.0 | MIT OR Apache-2.0 | – | d3d12, hashbrown, vulkan | – | arquivo |
| `guillotiere` | 0.7.0 | MIT/Apache-2.0 | DW | ∅ | ∅ | arquivo |
| `half` | 2.7.1 | MIT OR Apache-2.0 | – | num-traits | num-traits | arquivo |
| `harfrust` | 0.15.0 | MIT | DW | default, std | default, std | arquivo |
| `hashbrown` | 0.16.1 | MIT OR Apache-2.0 | – | allocator-api2, default, default-hasher, equivalent, inline-more, raw-entry | – | arquivo |
| `hashbrown` | 0.17.2 | MIT OR Apache-2.0 | DW | default-hasher, inline-more | default-hasher, inline-more | arquivo |
| `image` | 0.25.10 | MIT OR Apache-2.0 | – | png | png | arquivo |
| `indexmap` | 2.15.0 | Apache-2.0 OR MIT | – | ∅ | ∅ | arquivo |
| `itertools` | 0.15.0 | MIT OR Apache-2.0 | DW | default, use_alloc, use_std | default, use_alloc, use_std | arquivo |
| `js-sys` | 0.3.108 | MIT OR Apache-2.0 | – | – | default, std, unsafe-eval | arquivo |
| `khronos_api` | 3.1.0 | Apache-2.0 | – | ∅ | – | pendente |
| `khronos-egl` | 6.0.0 | MIT/Apache-2.0 | – | 1_0, 1_1, 1_2, 1_3, 1_4, 1_5, default, dynamic, libloading | – | arquivo |
| `kittest` | 0.5.0 | MIT OR Apache-2.0 | – | default | – | arquivo |
| `kurbo` | 0.13.2 | Apache-2.0 OR MIT | DW | std | std | arquivo |
| `libc` | 0.2.192 | MIT OR Apache-2.0 | – | default, std | – | arquivo |
| `libloading` | 0.8.9 | ISC | – | ∅ | – | arquivo |
| `libm` | 0.2.16 | MIT | – | arch, default | arch, default | arquivo |
| `linebender_resource_handle` | 0.1.1 | Apache-2.0 OR MIT | DW | std | std | arquivo |
| `litrs` | 1.1.0 | MIT OR Apache-2.0 | – | ∅ | ∅ | arquivo |
| `lock_api` | 0.4.14 | MIT OR Apache-2.0 | DW | atomic_usize, default | atomic_usize, default | arquivo |
| `log` | 0.4.35 | MIT OR Apache-2.0 | DW | ∅ / alloc,std | alloc, std | arquivo |
| `miniz_oxide` | 0.8.9 | MIT OR Zlib OR Apache-2.0 | – | default, simd, simd-adler32, with-alloc | default, simd, simd-adler32, with-alloc | arquivo |
| `miniz_oxide` | 0.9.1 | MIT OR Zlib OR Apache-2.0 | – | default, simd, simd-adler32, with-alloc | default, simd, simd-adler32, with-alloc | arquivo |
| `moxcms` | 0.8.2 | BSD-3-Clause OR Apache-2.0 | – | avx, avx_luts, avx_shaper_fixed_point_paths, avx_shaper_paths, default, lut, neon, neon_luts, neon_shaper_fixed_point_paths, neon_shaper_paths, sse, sse_luts, sse_shaper_fixed_point_paths, sse_shaper_paths | avx, avx_luts, avx_shaper_fixed_point_paths, avx_shaper_paths, default, lut, neon, neon_luts, neon_shaper_fixed_point_paths, neon_shaper_paths, sse, sse_luts, sse_shaper_fixed_point_paths, sse_shaper_paths | arquivo |
| `naga` | 30.0.2 | MIT OR Apache-2.0 | – | default, glsl-out, hlsl-out, spv-out, wgsl-in | default, glsl-out, wgsl-in | arquivo |
| `naga-types` | 30.0.2 | MIT OR Apache-2.0 | – | std | std | arquivo |
| `nohash-hasher` | 0.2.0 | Apache-2.0 OR MIT | DW | default, std | default, std | arquivo |
| `num-traits` | 0.2.19 | MIT OR Apache-2.0 | DW | default, libm, std | default, libm, std | arquivo |
| `oficina-parity` | 0.1.0 | MIT | DW | ∅ | ∅ | raiz |
| `oficina-ui` | 0.1.0 | MIT | DW | ∅ | ∅ | raiz |
| `once_cell` | 1.21.4 | MIT OR Apache-2.0 | DW | alloc, race, std | alloc, race, std | arquivo |
| `ordered-float` | 5.5.1 | MIT | – | ∅ | – | arquivo |
| `parking_lot` | 0.12.5 | MIT OR Apache-2.0 | DW | default | default | arquivo |
| `parking_lot_core` | 0.9.12 | MIT OR Apache-2.0 | DW | ∅ | ∅ | arquivo |
| `peniko` | 0.6.1 | Apache-2.0 OR MIT | DW | bytemuck, std | bytemuck, std | arquivo |
| `percent-encoding` | 2.3.2 | MIT OR Apache-2.0 | – | – | alloc, default, std | arquivo |
| `pin-project-lite` | 0.2.19 | Apache-2.0 OR MIT | – | – | ∅ | arquivo |
| `png` | 0.18.1 | MIT OR Apache-2.0 | – | ∅ | ∅ | arquivo |
| `pollster` | 1.0.3 | MIT OR Apache-2.0 | – | ∅ | – | arquivo |
| `polycool` | 0.4.0 | MIT OR Apache-2.0 | DW | std | std | arquivo |
| `presser` | 0.3.1 | MIT OR Apache-2.0 | – | ∅ | – | arquivo |
| `proc-macro2` | 1.0.113 | MIT OR Apache-2.0 | DW | default, proc-macro | default, proc-macro | arquivo |
| `profiling` | 1.0.18 | MIT OR Apache-2.0 | DW | ∅ | ∅ | pendente |
| `pxfm` | 0.2.5 | BSD-3-Clause OR Apache-2.0 | – | default | default | arquivo |
| `quote` | 1.0.47 | MIT OR Apache-2.0 | DW | default, proc-macro | default, proc-macro | arquivo |
| `range-alloc` | 0.1.5 | MIT OR Apache-2.0 | – | ∅ | – | arquivo |
| `raw-window-handle` | 0.6.2 | MIT OR Apache-2.0 OR Zlib | – | alloc, std | alloc, std | arquivo |
| `read-fonts` | 0.46.0 | MIT OR Apache-2.0 | DW | std | std | arquivo |
| `renderdoc-sys` | 1.1.0 | MIT OR Apache-2.0 | – | ∅ | – | arquivo |
| `rustc-hash` | 1.1.0 | Apache-2.0/MIT | – | ∅ | ∅ | arquivo |
| `rustc-hash` | 2.1.5 | Apache-2.0 OR MIT | – | default, std | default, std | arquivo |
| `rustversion` | 1.0.23 | MIT OR Apache-2.0 | W | – | ∅ | arquivo |
| `scopeguard` | 1.2.0 | MIT OR Apache-2.0 | DW | ∅ | ∅ | arquivo |
| `self_cell` | 1.3.0 | Apache-2.0 OR GPL-2.0-only | DW | ∅ | ∅ | arquivo |
| `send_wrapper` | 0.6.0 | MIT/Apache-2.0 | – | – | ∅ | arquivo |
| `serde` | 1.0.230 | MIT OR Apache-2.0 | – | default, derive, serde_derive, std | – | arquivo |
| `serde_core` | 1.0.230 | MIT OR Apache-2.0 | – | alloc, result, std | – | arquivo |
| `serde_derive` | 1.0.230 | MIT OR Apache-2.0 | – | default | – | arquivo |
| `serde_spanned` | 1.1.3 | MIT OR Apache-2.0 | – | alloc, serde | – | arquivo |
| `simd-adler32` | 0.3.10 | MIT | – | const-generics, default, std | const-generics, default, std | arquivo |
| `skrifa` | 0.49.0 | MIT OR Apache-2.0 | DW | autohint_shaping, std | autohint_shaping, std | arquivo |
| `slab` | 0.4.12 | MIT | – | – | std | arquivo |
| `slotmap` | 1.1.1 | Zlib | – | – | default, std | arquivo |
| `smallvec` | 1.16.7 | MIT OR Apache-2.0 | DW | const_generics, const_new, union | const_generics, const_new, union | arquivo |
| `spirv` | 0.4.0+sdk-1.4.341.0 | Apache-2.0 | – | ∅ | – | pendente |
| `stable_deref_trait` | 1.2.1 | MIT OR Apache-2.0 | DW | alloc | alloc | arquivo |
| `static_assertions` | 1.1.0 | MIT OR Apache-2.0 | – | ∅ | ∅ | arquivo |
| `syn` | 2.0.119 | MIT OR Apache-2.0 | – | clone-impls, default, derive, full, parsing, printing, proc-macro | clone-impls, default, derive, full, parsing, printing, proc-macro | arquivo |
| `syn` | 3.0.14 | MIT OR Apache-2.0 | DW | clone-impls, default, derive, extra-traits, fold, full, parsing, printing, proc-macro, visit | clone-impls, default, derive, extra-traits, fold, full, parsing, printing, proc-macro, visit, visit-mut | arquivo |
| `synstructure` | 0.14.0 | MIT | DW | default, proc-macro | default, proc-macro | arquivo |
| `thiserror` | 2.0.27 | MIT OR Apache-2.0 | DW | default, std | default, std | arquivo |
| `thiserror-impl` | 2.0.27 | MIT OR Apache-2.0 | DW | ∅ | ∅ | arquivo |
| `toml` | 1.2.3+spec-1.1.0 | MIT OR Apache-2.0 | – | parse, serde | – | arquivo |
| `toml_datetime` | 1.1.3+spec-1.1.0 | MIT OR Apache-2.0 | – | alloc, serde | – | arquivo |
| `toml_parser` | 1.1.7+spec-1.1.0 | MIT OR Apache-2.0 | – | alloc | – | arquivo |
| `type-map` | 0.5.1 | MIT/Apache-2.0 | – | ∅ | ∅ | arquivo |
| `unicode-general-category` | 1.1.0 | Apache-2.0 | DW | ∅ | ∅ | arquivo |
| `unicode-ident` | 1.0.27 | (MIT OR Apache-2.0) AND Unicode-3.0 | DW | ∅ | ∅ | arquivo |
| `unicode-properties` | 0.1.5 | (MIT OR Apache-2.0) AND Unicode-3.0 | DW | emoji | emoji | arquivo |
| `unicode-segmentation` | 1.14.0 | MIT OR Apache-2.0 | DW | ∅ | ∅ | arquivo |
| `unicode-width` | 0.2.3 | MIT OR Apache-2.0 | – | cjk, default | cjk, default | arquivo |
| `uuid` | 1.30.0 | Apache-2.0 OR MIT | DW | ∅ | ∅ | arquivo |
| `vello_common` | 0.4.0 | Apache-2.0 OR MIT | DW | std | std | arquivo |
| `vello_cpu` | 0.4.0 | Apache-2.0 OR MIT | DW | f32_pipeline, std, u8_pipeline | f32_pipeline, std, u8_pipeline | arquivo |
| `version_check` | 0.9.5 | MIT/Apache-2.0 | DW | ∅ | ∅ | arquivo |
| `wasm-bindgen` | 0.2.131 | MIT OR Apache-2.0 | W | – | default, std | arquivo |
| `wasm-bindgen-futures` | 0.4.81 | MIT OR Apache-2.0 | – | – | default, std | arquivo |
| `wasm-bindgen-macro` | 0.2.131 | MIT OR Apache-2.0 | W | – | ∅ | arquivo |
| `wasm-bindgen-macro-support` | 0.2.131 | MIT OR Apache-2.0 | W | – | ∅ | arquivo |
| `wasm-bindgen-shared` | 0.2.131 | MIT OR Apache-2.0 | W | – | ∅ | arquivo |
| `web-sys` | 0.3.108 | MIT OR Apache-2.0 | – | – | ver WEB-SYS | arquivo |
| `web-time` | 1.1.0 | MIT OR Apache-2.0 | – | ∅ | ∅ | arquivo |
| `wgpu` | 30.0.2 | MIT OR Apache-2.0 | – | dx12, gles, metal, std, vulkan, web, wgsl | default, dx12, fragile-send-sync-non-atomic-wasm, gles, metal, parking_lot, std, vulkan, web, webgl, webgpu, wgpu-core, wgsl | arquivo |
| `wgpu-core` | 30.0.2 | MIT OR Apache-2.0 | – | default, dx12, gles, metal, portable-atomic, renderdoc, std, vulkan, wgpu-core-deps-windows-linux-android, wgsl | default, dx12, fragile-send-sync-non-atomic-wasm, gles, metal, std, vulkan, webgl, wgpu-core-deps-wasm, wgsl | arquivo |
| `wgpu-core-deps-wasm` | 30.0.2 | MIT OR Apache-2.0 | – | – | webgl | arquivo |
| `wgpu-core-deps-windows-linux-android` | 30.0.2 | MIT OR Apache-2.0 | – | dx12, gles, renderdoc, vulkan | – | arquivo |
| `wgpu-hal` | 30.0.2 | MIT OR Apache-2.0 | – | dx12, gles, portable-atomic, renderdoc, vulkan | fragile-send-sync-non-atomic-wasm, gles | arquivo |
| `wgpu-naga-bridge` | 30.0.2 | MIT OR Apache-2.0 | – | ∅ | ∅ | arquivo |
| `wgpu-types` | 30.0.2 | MIT OR Apache-2.0 | – | std, web | fragile-send-sync-non-atomic-wasm, std, web | arquivo |
| `windows` | 0.62.2 | MIT OR Apache-2.0 | – | Win32, Win32_Devices, Win32_Devices_DeviceAndDriverInstallation, Win32_Devices_Display, Win32_Foundation, Win32_Graphics, Win32_Graphics_Direct3D, Win32_Graphics_Direct3D12, Win32_Graphics_Direct3D_Dxc, Win32_Graphics_Direct3D_Fxc, Win32_Graphics_DirectComposition, Win32_Graphics_Dxgi, Win32_Graphics_Dxgi_Common, Win32_Graphics_Gdi, Win32_Graphics_OpenGL, Win32_Security, Win32_System, Win32_System_Diagnostics, Win32_System_Diagnostics_Debug, Win32_System_Kernel, Win32_System_LibraryLoader, Win32_System_Performance, Win32_System_Threading, Win32_UI, Win32_UI_WindowsAndMessaging, default, std | – | arquivo |
| `windows-collections` | 0.3.2 | MIT OR Apache-2.0 | – | std | – | arquivo |
| `windows-core` | 0.62.2 | MIT OR Apache-2.0 | – | std | – | arquivo |
| `windows-future` | 0.3.2 | MIT OR Apache-2.0 | – | std | – | arquivo |
| `windows-implement` | 0.60.2 | MIT OR Apache-2.0 | – | ∅ | – | arquivo |
| `windows-interface` | 0.59.3 | MIT OR Apache-2.0 | – | ∅ | – | arquivo |
| `windows-link` | 0.2.1 | MIT OR Apache-2.0 | D | ∅ | – | arquivo |
| `windows-numerics` | 0.3.1 | MIT OR Apache-2.0 | – | std | – | arquivo |
| `windows-result` | 0.4.1 | MIT OR Apache-2.0 | – | std | – | arquivo |
| `windows-strings` | 0.5.1 | MIT OR Apache-2.0 | – | std | – | arquivo |
| `windows-threading` | 0.2.1 | MIT OR Apache-2.0 | – | ∅ | – | arquivo |
| `winnow` | 1.0.5 | MIT | – | ∅ | – | arquivo |
| `xml-rs` | 0.8.29 | MIT | – | ∅ | – | arquivo |
| `yoke` | 0.8.4 | Unicode-3.0 | DW | alloc, default, derive, zerofrom | alloc, default, derive, zerofrom | arquivo |
| `yoke-derive` | 0.8.4 | Unicode-3.0 | DW | ∅ | ∅ | arquivo |
| `zerocopy` | 0.8.66 | BSD-2-Clause OR Apache-2.0 OR MIT | DW | derive, simd, zerocopy-derive | derive, simd, zerocopy-derive | arquivo |
| `zerocopy-derive` | 0.8.66 | BSD-2-Clause OR Apache-2.0 OR MIT | – | ∅ | ∅ | arquivo |
| `zerofrom` | 0.1.8 | Unicode-3.0 | DW | alloc, derive | alloc, derive | arquivo |
| `zerofrom-derive` | 0.1.8 | Unicode-3.0 | DW | ∅ | ∅ | arquivo |

### WEB-SYS

As 111 features de `web-sys` em W incluem as transitivas. A declaração direta pede `HtmlCanvasElement`. Uma API resolvida não concede permissão nem garante suporte no aparelho.

`AddEventListenerOptions`, `AngleInstancedArrays`, `BinaryType`, `Blob`, `BlobPropertyBag`, `CanvasRenderingContext2d`, `Clipboard`, `ClipboardEvent`, `ClipboardItem`, `CompositionEvent`, `CssStyleDeclaration`, `DataTransfer`, `DataTransferItem`, `DataTransferItemList`, `Document`, `DocumentFragment`, `DomRect`, `DomRectReadOnly`, `DragEvent`, `Element`, `Event`, `EventListener`, `EventTarget`, `ExtBlendMinmax`, `ExtColorBufferFloat`, `ExtColorBufferHalfFloat`, `ExtDisjointTimerQuery`, `ExtFragDepth`, `ExtSRgb`, `ExtShaderTextureLod`, `ExtTextureFilterAnisotropic`, `File`, `FileList`, `FocusEvent`, `FocusOptions`, `HtmlCanvasElement`, `HtmlElement`, `HtmlImageElement`, `HtmlInputElement`, `HtmlMediaElement`, `HtmlVideoElement`, `ImageBitmap`, `ImageData`, `InputEvent`, `KeyboardEvent`, `Location`, `MediaQueryList`, `MediaQueryListEvent`, `MouseEvent`, `Navigator`, `Node`, `NodeList`, `OesElementIndexUint`, `OesStandardDerivatives`, `OesTextureFloat`, `OesTextureFloatLinear`, `OesTextureHalfFloat`, `OesTextureHalfFloatLinear`, `OesVertexArrayObject`, `OffscreenCanvas`, `OvrMultiview2`, `Performance`, `PointerEvent`, `ResizeObserver`, `ResizeObserverBoxOptions`, `ResizeObserverEntry`, `ResizeObserverOptions`, `ResizeObserverSize`, `ShadowRoot`, `Storage`, `TextMetrics`, `Touch`, `TouchEvent`, `TouchList`, `UiEvent`, `VideoFrame`, `WebGl2RenderingContext`, `WebGlActiveInfo`, `WebGlBuffer`, `WebGlFramebuffer`, `WebGlProgram`, `WebGlQuery`, `WebGlRenderbuffer`, `WebGlRenderingContext`, `WebGlSampler`, `WebGlShader`, `WebGlShaderPrecisionFormat`, `WebGlSync`, `WebGlTexture`, `WebGlTransformFeedback`, `WebGlUniformLocation`, `WebGlVertexArrayObject`, `WebglColorBufferFloat`, `WebglCompressedTextureAstc`, `WebglCompressedTextureEtc`, `WebglCompressedTextureEtc1`, `WebglCompressedTexturePvrtc`, `WebglCompressedTextureS3tc`, `WebglCompressedTextureS3tcSrgb`, `WebglDebugRendererInfo`, `WebglDebugShaders`, `WebglDepthTexture`, `WebglDrawBuffers`, `WebglLoseContext`, `WheelEvent`, `Window`, `WorkerGlobalScope`, `WorkerNavigator`, `console`, `default`, `std`.

## Atualização da bancada de cena · feature scene

A matriz acima preserva o corte do editor com os arquivos Cargo de `6fed85924463cf690ce1b46cc7f8aaaef3650514`. Esta seção registra somente o que mudou na experimental. A referência visual e funcional segue em [fe9df17](CENA-F0.md). A auditoria usou Cargo 1.101.0 em modo congelado, com manifestos, lock e arquivos do registro local. Sem download, compilação ou execução dos exemplos nesta conferência.

### Identidade e proveniência

| SHA-256 dos arquivos em native/ui, com LF | Editor em 6fed859 | Recorte com os exemplos de cena |
|---|---|---|
| Cargo.toml | `ffa5fa792971e128cb0a2cd88357ef35c127049c640ba9b63bc18b3d96732506` | `137ef1aa1279c779c5f227bd38e541072b22c44327e077d64c88e57a2e26864e` |
| Cargo.lock | `3df25ad8f9040161ea7a490fca63820f1c77ffe59eddaa6afab0cfbeb24f7de3` | `ffb57c79b6ad9a8958a6805d96497f0e9c0e5a86da6a6e166921b95e4cf4818f` |

As 285 entradas do lock permanecem. A única entrada que mudou foi `oficina-ui 0.1.0`, com duas novas referências diretas a pacotes que já estavam no lock. Nenhum pacote externo mudou de versão, origem ou checksum. Com `scene` e desenvolvimento, os 160 externos da união dos dois alvos voltaram a coincidir com a licença declarada nos respectivos manifestos e com o SHA-256 dos arquivos `.crate` em cache. Permanecem os 13 casos sem texto na raiz identificados acima.

### O que passou a ser direto

| Pacote e licença declarada | Arquivo do registro e SHA-256 | Uso e obrigação a revisar |
|---|---|---|
| `wgpu =30.0.2` · MIT OR Apache-2.0 · Rust mínimo declarado 1.87.0 | `wgpu-30.0.2.crate` · `146fc3d654250e6207921a66c87534c621bc886c70df83dcf466c1d66813810e` | Dependência normal opcional D e W com defaults e `webgl`. O pacote tem `LICENSE.MIT` e `LICENSE.APACHE`. Rever a inclusão nas duas distribuições se o renderizador for adotado. |
| `pollster =1.0.3` · MIT OR Apache-2.0 · Rust mínimo declarado 1.69 | `pollster-1.0.3.crate` · `7e9b9cf600136f5b976fbc5727d58c26e1ecab8ee23088d44ef1c7af793550ab` | Dependência de desenvolvimento em `cfg(not(target_arch = "wasm32"))`, também via egui_kittest. O pacote tem `LICENSE-MIT` e `LICENSE-APACHE`. Rever avisos se o exemplo ou ferramenta for distribuído. |

Para cada pacote, registrar a opção de licença escolhida. Pela via MIT, conservar os avisos de copyright e permissão em cópias ou partes substanciais. Pela via Apache-2.0, fornecer a licença e observar as regras de atribuição, avisos NOTICE quando aplicáveis e marcação de arquivos modificados. A escolha não resolve licenças de terceiros incorporados. A revisão dos transitivos, fontes, shaders, código gerado e ativos continua necessária por artefato. Esta leitura não constitui liberação jurídica.

### Alvos e diferença de resolução

- A feature `scene = ["dep:wgpu"]` habilita `native/ui/src/render` e é exigida pelos exemplos `scene` e `scene_web`. Os passes de modelo e trajetórias acessam wgpu diretamente, preservando o editor egui. O teste desktop já o recebia por egui_kittest e egui-wgpu. O exemplo web já o recebia por eframe e egui-wgpu. O cliente distribuído continua inalterado.
- D usa `native/ui/examples/scene.rs` com `pollster::block_on` para inicializar a sonda e obter a camada RGBA fora da tela. A espera bloqueante pertence ao exemplo. Pollster não entra na biblioteca com `normal,build` nem no alvo W. W usa `native/ui/examples/scene_web.rs`, um cdylib com ponte assíncrona wasm-bindgen, superfície de canvas e os mesmos passes em `examples/scene_support/mod.rs`.
- Com arestas de desenvolvimento, a diferença de features por pacote em D é `scene` na raiz, mais `default, parking_lot, webgl, webgpu, wgpu-core` em wgpu e `webgl` em wgpu-core. Em W, apenas a raiz ganha `scene`, pois o grafo de desenvolvimento já selecionava as demais. Uma feature não comprova o backend efetivo. A biblioteca W com cena sem dev não solicita `fragile-send-sync-non-atomic-wasm` em wgpu, presente na bancada W com dev.

| Arestas e seleção | D | W | Comuns | União |
|---|---:|---:|---:|---:|
| normal,build sem scene | 63 | 69 | 62 | 70 |
| normal,build com scene | 114 | 103 | 86 | 131 |
| normal,build,dev sem scene | 142 | 122 | 102 | 162 |
| normal,build,dev com scene | 142 | 122 | 102 | 162 |

São pares nome/versão incluindo a raiz e a biblioteca local. A coluna Base da matriz histórica muda com `scene` conforme a lista abaixo. Nenhuma entrada saiu. Os 61 pares adicionais já faziam parte da matriz de desenvolvimento. Entre eles, `gl_generator`, `khronos_api` e `spirv` passam ao recorte D sem dev e exigem a busca de textos e avisos mencionada anteriormente. Mesmo sem dev, o grafo inclui compilação no host. A inclusão em um binário distribuível deve ser determinada no empacotamento.

- **Entram em D e W (+24)** · `bit-set 0.10.0`, `bit-vec 0.9.1`, `cfg_aliases 0.2.2`, `codespan-reporting 0.13.1`, `document-features 0.2.12`, `equivalent 1.0.3`, `glow 0.17.0`, `half 2.7.1`, `indexmap 2.15.0`, `libm 0.2.16`, `litrs 1.1.0`, `naga 30.0.2`, `naga-types 30.0.2`, `raw-window-handle 0.6.2`, `rustc-hash 1.1.0`, `static_assertions 1.1.0`, `syn 2.0.119`, `unicode-width 0.2.3`, `wgpu 30.0.2`, `wgpu-core 30.0.2`, `wgpu-hal 30.0.2`, `wgpu-naga-bridge 30.0.2`, `wgpu-types 30.0.2`, `zerocopy-derive 0.8.66`.
- **Entram somente em D (+27)** · `allocator-api2 0.2.22`, `ash 0.38.0+1.3.281`, `gl_generator 0.14.0`, `glutin_wgl_sys 0.6.1`, `gpu-allocator 0.28.0`, `hashbrown 0.16.1`, `khronos_api 3.1.0`, `khronos-egl 6.0.0`, `libc 0.2.192`, `libloading 0.8.9`, `ordered-float 5.5.1`, `presser 0.3.1`, `range-alloc 0.1.5`, `renderdoc-sys 1.1.0`, `spirv 0.4.0+sdk-1.4.341.0`, `wgpu-core-deps-windows-linux-android 30.0.2`, `windows 0.62.2`, `windows-collections 0.3.2`, `windows-core 0.62.2`, `windows-future 0.3.2`, `windows-implement 0.60.2`, `windows-interface 0.59.3`, `windows-numerics 0.3.1`, `windows-result 0.4.1`, `windows-strings 0.5.1`, `windows-threading 0.2.1`, `xml-rs 0.8.29`.
- **Entram somente em W (+10)** · `futures-core 0.3.34`, `futures-task 0.3.34`, `futures-util 0.3.34`, `js-sys 0.3.108`, `pin-project-lite 0.2.19`, `slab 0.4.12`, `slotmap 1.1.1`, `wasm-bindgen-futures 0.4.81`, `web-sys 0.3.108`, `wgpu-core-deps-wasm 30.0.2`.

Para reproduzir, repetir os dois comandos `cargo tree --frozen` do corte inicial com e sem `--features scene`, tanto com `--edges normal,build` quanto com `--edges normal,build,dev`. Agrupar por nome e versão antes de contar. Conferir as arestas diretas com `--invert wgpu` em D e W e `--invert pollster` em D com dev. Comparar o lock com `git show 6fed859:native/ui/Cargo.lock` e os checksums com o cache local.

### Limite do aceite e retorno

A origem descrita em [CENA-F0](CENA-F0.md) continua sendo o controle da comparação. O recorte de código solicita limite 2D de 8192, usa limites WebGL2 na via GL e prevê quatro amostras e stencil na camada de trajetórias. Esses requisitos devem ser confrontados com o dispositivo efetivo. As medições do editor não validam esses passes. Conferir separadamente camadas, composição, câmera, detalhe, seleção, backend e recuperação em cada alvo, inclusive sem WebGPU. Preservar os caminhos da main disponíveis em aparelhos com menos recursos. Em divergência, isolar `scene` e manter a versão anterior. Para reproduzir integralmente o corte anterior, restaurar o conjunto coerente de manifesto, lock, fontes e artefatos do editor, pois desativar a feature ainda deixa a aresta direta de desenvolvimento de pollster.

## Composição do inspetor

A feature opcional inspector-scene consome egui-wgpu 0.38.1 diretamente. Biblioteca já presente no lock de egui_kittest e eframe. A única diferença do lock foi a dependência explícita em oficina-ui. Checksum e82e660b4546ed85f3130a3aed566861d59fa3b01ed2dc61c42b63224c64088e. Licença MIT OR Apache-2.0. Reutiliza o renderizador fixado para compor texturas de modelo e caminhos no mesmo contexto da UI, papel da sobreposição canvas/WebGL2 da referência. Sem versão de pacote adicional. [Evidência nos dois alvos](INSPETOR-RUST.md). Medições de memória, velocidade e revisão para distribuir seguem abertas.

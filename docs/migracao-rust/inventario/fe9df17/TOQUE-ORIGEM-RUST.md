# REG-ZERO-21 · câmera por toque durante a escolha de G54

[Superfície e mouse](SUPERFICIE-ORIGEM-RUST.md) · [Checklist](EXECUCAO.md).
Referência portátil em execução na revisão `fe9df17bdc9875d3366f924650b79fb10d4da0c5`,
pt-BR, DPR 1, Paralelo 3D a 1× até a primeira pausa da haste, Definir zero.
Tablet paisagem 1024×768 e retrato 768×1024 emulados. Clássico sem toque nesta referência.

## Contratos do conjunto

- [x] 21a. `src/ui/touch-gestures.js`, eventos de `src/app/app.js` e
  `tests/auto/ui/touch-gestures.test.mjs`. Gesto curto, limiar de 9 px CSS, rotação,
  captura pelo segundo dedo, deslocamento, abertura mínima 24, zona morta 12, pinça
  sem salto, âncora da escolha em −10, zoom limitado, saída do segundo dedo sem
  iniciar outra rotação, novo contato e cancelamento. Guarda contra acionamento de alça.
  `native/src/editor/touch_navigation.rs` reutiliza a câmera e os gestos, sem comandar o estoque.
  Seis testes originais e seis em `native/tests/touch_navigation.rs` passaram.
  Os cenários de pintura e relevo no JS não qualificam esses recursos no Rust.
- [x] 21b. `native/ui/examples/detail_support/timeline/origin/touch.rs` recebe
  `egui::Event::Touch` no nativo. No WebRunner, `web_touch.rs` escuta PointerEvent no canvas
  e libera os ouvintes ao sair. A referência cruza o limiar antes de o navegador
  entregar touchmove. Usar apenas uma fonte para a câmera e os controles egui
  para a escolha. Mesmas dependências, habilitados PointerEvent e DomRect de
  web-sys 0.3.108 (MIT ou Apache-2.0). Sem mudança de lock ou entrada JS de produto.
- [x] 21c. 24 estados em cada orientação e alvo. Windows DX12 fora da tela com
  contatos injetados em egui, 5.328/5.328 valores. Edge WebGPU paisagem e WebGL2
  retrato sem adaptador, 5.328/5.328. Conferir câmera, revisões, foco, caixas das 18
  alças, arrasto, dimensões, relógio, volume e pausa sem reconhecimento. A identidade do
  estoque final (82.944 alturas) foi conferida contra o hash constante da referência
  em cada linha. Não são 96 leituras independentes do buffer. Repetição adicional
  em WebGL2 retrato da sequência de cancelamento, reabertura e confirmação passou.
- [ ] 21v. Nenhum dos 16 pares de recortes tem RGBA idêntico. Comparar também
  abas laterais, texto, opacidade, rodapé e janela inteira. Permanecem em aberto
  câmera da simulação fora do seletor, escalas diferentes, caneta, multitoque físico,
  Android/iPad, teclado virtual, instalação e atualização offline. Não promover.

## Reprodução isolada

1. A partir do ambiente local de [20](SUPERFICIE-ORIGEM-RUST.md), preservar os
   diretórios anteriores. O produtor `node tests/parity/region-origin-touch.cjs`
   usa a entrada real e contatos CDP. Reusar o relatório intacto em
   `artifacts/131/region-origin-touch/reference` e os oráculos de 18 e 20.
2. Em cada novo `OFICINA_REGION_FIELDS=artifacts/131/region-live/run-N` executar
   `node tests/parity/region-live-check.cjs --prepare`,
   `node tests/parity/region-origin-resume-check.cjs --prepare` e
   `node tests/parity/region-origin-touch-check.cjs --prepare`. Só entradas e eventos vão para o executor.
3. Executar `node --test tests/auto/ui/touch-gestures.test.mjs` e
   `cargo test --offline --locked --manifest-path native/Cargo.toml --test touch_navigation`.
   Com `OFICINA_LIVE_PICKER=touch` compilar uma vez por alvo como em 20. Rodar
   `live_assembly --nocapture` no Windows com `OFICINA_ONLY=landscape` e depois
   `portrait`. Remover o filtro para comparar o par.
4. Web como em 20, `node tests/parity/region-live-web.cjs` com
   `OFICINA_ONLY/OFICINA_LIVE_BACKEND` em `landscape/web` e `portrait/absent`.
   Adicionalmente `gesture` no segundo perfil. Para cada saída touch rodar
   `node tests/parity/region-origin-touch-check.cjs --measure` adicionando
   `--web-samples` no navegador. Esse modo mede as diferenças sem dar aceite visual.
   O teste sem a opção exige igualdade de pixels e requer destino livre.
5. Se divergir, isolar a entrada e manter o canal atual. Referência de retorno local
   `49d82f2`, sem apagar volumes, capturas ou alterar o aplicativo original.

| Arquivo | SHA-256 |
|---|---|
| referência report.json | `5c6d7ec629342bc62e035d2b12616ac96e6544864b17b2abe429aa407b2f592c` |
| run-54 touch-all-native.json | `e664c62f4966f932cf992bfca842bdcd15e6c383fd48572a7a325e521fce9619` |
| run-55 touch-landscape-web.json | `69016d40b4b39c10dad17c86fee34d80d10b379b0afc2509cbd0aa03167baa7d` |
| run-55 touch-portrait-absent.json | `89bbbb248df68ec4692c2d120478d36cad8a00acd5044df3f8a17884ede37557` |
| run-55 portrait-gesture.absent.json | `2a0ef50674499bfab3008ac8ede89ad5cb3c6a974b77b2e62244ffa59177ac67` |
| run-55 detail_web_bg.wasm | `6d42087cb31e67cd4fbfa736eacf63ca22edd60c59d36a262bce575ddfffe290` |

Entre 17h36 e 17h42 (31/12, UTC−3), cerca de 75 s identificáveis de compilação e
ensaios em 6 min, aproximadamente 20% como mínimo. Referência 17h36m38–49,
dois alvos sobrepostos 17h40m12–17h41 e complemento 17h41m20–35. Não somar
processos paralelos. A janela curta não separa toda a espera da edição ou da
comparação visual e não demonstra tendência em relação à hora anterior.

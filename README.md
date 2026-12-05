# Pixel Island — Survival

Jogo 2D de sobrevivência original feito com React, Vite e Phaser 3. A seed determina terreno, cavernas, recursos e trechos de bioma. A simulação mantém somente uma área próxima do jogador ativa para economizar memória e processamento.

## Executar localmente

- `npm install`
- `npm run dev` inicia o jogo no navegador.
- `npm test` executa testes das mecânicas e da API.
- `npm run build` gera a versão de produção em `dist/`.
- `npm run server` inicia a API opcional em `http://localhost:3001`.

O jogo não depende da API para funcionar. Para ativar histórias opcionais, copie `.env.example` para `.env` e configure `GEMINI_API_KEY` no servidor. A chave não é enviada ao cliente.

## Jogar

Use A/D ou as setas para andar; W, seta para cima ou Espaço para saltar. Escolha coleta, combate ou construção e clique em blocos ou inimigos próximos. Biomas têm vegetação e frequência de minérios diferentes. Fabrique lança, picareta, paredes e fogueira. Coma frutas para recuperar fome; fome zerada causa perda gradual de vida. Inimigos aparecem à noite e perseguem o jogador. O progresso salva automaticamente, mantém cópia local de segurança e aceita exportação/importação JSON com validação.

/* ============================================================
   CONFIGURAÇÃO: medidas das capas, luz padrão e constantes (os números do projeto ficam aqui)
   ============================================================ */

// Medidas da ARTE impressa, em milímetros (as suas medições de capa de DVD)
//   front / back = frente e contra-capa · spine = lombada · height = altura · depth = espessura da caixa
const SIZES={
  dvd :{front:130,back:130,spine:13,  height:185,depth:13},   // espessura 13 mm = lombada (arte 1:1)
  slim:{front:130,back:130,spine:7,   height:185,depth:7},
  cd  :{front:126,back:140,spine:10.3,height:122,depth:10.3},
  box :{W:135,H:190,wrapH:188.5},
  glbMeshDepth:14.5   // espessura original do modelo C.R DVD (é achatado até SIZES.dvd.depth)   // tamanho físico da caixa de DVD (largura, altura, altura da capa)
};

// Luz: direção (x,y,z), brilho da luz (br) e brilho do plástico (gl)
const LIGHT_DEFAULT={dir:[500,140,160],br:1,gl:.35};                  // botão "Restaurar luz"
const LIGHT_MINE={name:'Minha luz',dir:[0,100,500],br:1.36,gl:.68};   // ícone da luz padronizada (Luz de frente)
const START_WITH_MINE=false;     // true = o app já abre com "Minha luz" ligada

// GIF girando: velocidades prontas (quadros × atraso em ms; uma volta = frames × delay) e padrões
const GIF_PRESETS={slow:{name:'Lenta',frames:72,delay:80},std:{name:'Normal',frames:60,delay:50},fast:{name:'Rápida',frames:36,delay:50}};
const GIF_STD={size:480,bg:'transparent',speed:'std'};   // opção "Padrão"
const GIF_MAX_FRAMES=150;                                  // limite de quadros da opção personalizada

// Qualidade da prévia: textura, resolução, escala do canvas e suavização (l = leve, m = médio, h = alto)
const QT={l:.5,m:.75,h:1},PM={l:5,m:7,h:10},PR={l:1,m:1,h:1.5},SSQ={l:1,m:2,h:2};

// Cores do verso holográfico "arco-íris"
const RB=['#ff5fd2','#ffd860','#7dffa0','#5fd4ff','#8a7dff'];


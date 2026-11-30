// =========================================================
// JOGO: ESFIRRASCLEAR
// Disciplina: Ciências (Alimentação Saudável e Nutrientes)
// =========================================================

(function () {
  "use strict";

  // Referências aos elementos da tela
  const canvas = document.getElementById("tela-jogo");
  const ctx = canvas.getContext("2d");

  const textoOnda = document.getElementById("texto-onda");
  const textoPontos = document.getElementById("texto-pontos");
  const textoNivelChef = document.getElementById("texto-nivel-chef");
  const barraPopularidade = document.getElementById("barra-popularidade");
  const barraPopularidadeWrap = document.getElementById("barra-popularidade-wrap");
  const textoFeedback = document.getElementById("texto-feedback");
  const iconeFeedback = document.getElementById("icone-feedback");

  const overlayTela = document.getElementById("overlay-tela");
  const overlayTitulo = document.getElementById("overlay-titulo");
  const overlayDescricao = document.getElementById("overlay-descricao");
  const btnIniciar = document.getElementById("btn-iniciar");
  const btnTema = document.getElementById("btn-tema");
  const btnDisparar = document.getElementById("btn-disparar");

  const botoesRecheio = {
    proteina: document.getElementById("btn-recheio-proteina"),
    carboidrato: document.getElementById("btn-recheio-carboidrato"),
    vitamina: document.getElementById("btn-recheio-vitamina")
  };

  // Configuração dos 3 tipos de esfirras e seus nutrientes
  const RECHEIOS = {
    proteina: {
      nome: "Carne",
      nutriente: "Proteína",
      tecla: "Z",
      corMassa: "#e3b36b",
      corRecheio: "#8c2d19",
      dicaAcerto: "Boa! A proteína da carne ajuda a construir e recuperar os músculos do lutador.",
      dicaErro: "Ops! Ele precisava de outro nutriente. Carne tem Proteína (para músculos)."
    },
    carboidrato: {
      nome: "Queijo",
      nutriente: "Carboidrato",
      tecla: "X",
      corMassa: "#e3b36b",
      corRecheio: "#f4c430",
      dicaAcerto: "Isso! O carboidrato dá energia rápida para o treino pesado de sumô.",
      dicaErro: "Recheio errado! Queijo e massa dão Carboidrato (energia rápida)."
    },
    vitamina: {
      nome: "Espinafre",
      nutriente: "Vitamina",
      tecla: "C",
      corMassa: "#e3b36b",
      corRecheio: "#2e8b57",
      dicaAcerto: "Perfeito! As vitaminas do espinafre fortalecem a saúde e a imunidade.",
      dicaErro: "Não era esse! O espinafre é rico em Vitaminas (protegem o corpo)."
    }
  };

  // Pedidos possíveis dos lutadores (ligando o desejo ao nutriente escolar)
  const PEDIDOS_POSSIVEIS = [
    { tipo: "proteina", fala: "Quero força nos músculos! (Proteína)" },
    { tipo: "carboidrato", fala: "Preciso de energia rápida! (Carboidrato)" },
    { tipo: "vitamina", fala: "Quero imunidade e saúde! (Vitamina)" }
  ];

  // Níveis visuais do personagem chef (evolução estética por pontos)
  const NIVEIS_CHEF = [
    { pontosMin: 0, titulo: "Aprendiz", corChapéu: "#ffffff", corFaixa: "#555555", dourado: false },
    { pontosMin: 150, titulo: "Cozinheiro Ágil", corChapéu: "#ffffff", corFaixa: "#c83e37", dourado: false },
    { pontosMin: 350, titulo: "Mestre do Parque", corChapéu: "#fff4cc", corFaixa: "#d48c1c", dourado: true },
    { pontosMin: 600, titulo: "Lenda das Esfirras", corChapéu: "#ffe066", corFaixa: "#8e24aa", dourado: true }
  ];

  // Estado geral da partida
  const estado = {
    jogando: false,
    ondaAtual: 1,
    totalOndas: 6,
    pontos: 0,
    maxScoreEstimado: 850,
    popularidade: 100,
    recheioAtual: "proteina",
    atirando: false,
    miraX: 520,
    miraY: 240,
    tempoUltimoTiro: 0,
    intervaloTiroMs: 210, // Cadência da lançadora ao segurar o botão
    tempoInicioPartida: 0,
    ultimoFrame: 0,
    esfirras: [],
    lutadores: [],
    particulas: [],
    lutadoresParaNascer: [],
    timerSpawn: 0,
    temaEscuro: false
  };

  // Posição fixa do balcão e do chef no lado esquerdo do parque
  const BALCAO_X = 135;
  const CHEF_X = 75;
  const CHEF_Y = 265;

  // =========================================================
  // CONTRATO COM O PORTAL ESCOLAR (postMessage)
  // =========================================================
  function notificarPortal(mensagem) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(mensagem, "*");
      }
    } catch (erro) {
      // Ignora caso seja aberto localmente fora de um iframe
    }
  }

  function enviarAlturaPortal() {
    const altura = document.documentElement.scrollHeight;
    notificarPortal({ type: "vrgame:resize", height: altura });
  }

  function aplicarTema(escuro) {
    estado.temaEscuro = Boolean(escuro);
    if (estado.temaEscuro) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }

  window.addEventListener("message", function (evento) {
    const dados = evento.data;
    if (!dados || typeof dados !== "object") return;

    if (dados.type === "vrgame:theme") {
      const escuro = dados.theme === "dark" || dados.dark === true;
      aplicarTema(escuro);
    }

    if (dados.type === "vrgame:fullscreen") {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(function () {});
      } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    }
  });

  window.addEventListener("resize", enviarAlturaPortal);

  // =========================================================
  // CONTROLES (TECLADO, MOUSE E TOQUE PARA CELULAR)
  // =========================================================
  function selecionarRecheio(tipo) {
    if (!RECHEIOS[tipo]) return;
    estado.recheioAtual = tipo;

    Object.keys(botoesRecheio).forEach(function (chave) {
      botoesRecheio[chave].classList.toggle("ativo", chave === tipo);
    });
  }

  Object.keys(botoesRecheio).forEach(function (chave) {
    botoesRecheio[chave].addEventListener("click", function () {
      selecionarRecheio(chave);
    });
  });

  window.addEventListener("keydown", function (evento) {
    const tecla = evento.key.toLowerCase();
    if (tecla === "z") selecionarRecheio("proteina");
    if (tecla === "x") selecionarRecheio("carboidrato");
    if (tecla === "c") selecionarRecheio("vitamina");
  });

  function atualizarPosicaoMira(clienteX, clienteY) {
    const rect = canvas.getBoundingClientRect();
    const escalaX = canvas.width / rect.width;
    const escalaY = canvas.height / rect.height;
    estado.miraX = Math.max(BALCAO_X + 30, (clienteX - rect.left) * escalaX);
    estado.miraY = Math.max(120, Math.min(canvas.height - 30, (clienteY - rect.top) * escalaY));
  }

  // Segurar botão esquerdo do mouse no canvas para atirar
  canvas.addEventListener("mousedown", function (evento) {
    if (evento.button !== 0) return;
    atualizarPosicaoMira(evento.clientX, evento.clientY);
    estado.atirando = true;
    btnDisparar.classList.add("atirando");
  });

  canvas.addEventListener("mousemove", function (evento) {
    atualizarPosicaoMira(evento.clientX, evento.clientY);
  });

  window.addEventListener("mouseup", function () {
    estado.atirando = false;
    btnDisparar.classList.remove("atirando");
  });

  // Suporte completo para toque no celular
  canvas.addEventListener("touchstart", function (evento) {
    evento.preventDefault();
    if (evento.touches.length > 0) {
      atualizarPosicaoMira(evento.touches[0].clientX, evento.touches[0].clientY);
      estado.atirando = true;
      btnDisparar.classList.add("atirando");
    }
  }, { passive: false });

  canvas.addEventListener("touchmove", function (evento) {
    evento.preventDefault();
    if (evento.touches.length > 0) {
      atualizarPosicaoMira(evento.touches[0].clientX, evento.touches[0].clientY);
    }
  }, { passive: false });

  canvas.addEventListener("touchend", function () {
    estado.atirando = false;
    btnDisparar.classList.remove("atirando");
  });

  // Botão grande "Segurar para Atirar" (ótimo para celular)
  btnDisparar.addEventListener("pointerdown", function (evento) {
    evento.preventDefault();
    // Mira automaticamente no lutador mais próximo se o jogador usar o botão
    if (estado.lutadores.length > 0) {
      const alvo = estado.lutadores[0];
      estado.miraX = alvo.x;
      estado.miraY = alvo.y;
    }
    estado.atirando = true;
    btnDisparar.classList.add("atirando");
  });

  window.addEventListener("pointerup", function () {
    estado.atirando = false;
    btnDisparar.classList.remove("atirando");
  });

  btnTema.addEventListener("click", function () {
    aplicarTema(!estado.temaEscuro);
  });

  btnIniciar.addEventListener("click", iniciarJogo);

  // =========================================================
  // FEEDBACK EDUCATIVO E INTERFACE
  // =========================================================
  function mostrarFeedback(mensagem, tipo) {
    textoFeedback.textContent = mensagem;
    if (tipo === "acerto") {
      iconeFeedback.textContent = "✅";
    } else if (tipo === "erro") {
      iconeFeedback.textContent = "⚠️";
    } else {
      iconeFeedback.textContent = "💡";
    }
  }

  function obterNivelChefAtual() {
    let nivel = NIVEIS_CHEF[0];
    for (let i = 0; i < NIVEIS_CHEF.length; i++) {
      if (estado.pontos >= NIVEIS_CHEF[i].pontosMin) {
        nivel = NIVEIS_CHEF[i];
      }
    }
    return nivel;
  }

  function atualizarPainel() {
    textoOnda.textContent = "Onda " + estado.ondaAtual + " / " + estado.totalOndas;
    textoPontos.textContent = estado.pontos;
    textoNivelChef.textContent = obterNivelChefAtual().titulo;

    const pop = Math.max(0, Math.min(100, estado.popularidade));
    barraPopularidade.style.width = pop + "%";
    barraPopularidadeWrap.setAttribute("aria-valuenow", String(Math.round(pop)));

    if (pop > 55) {
      barraPopularidade.style.backgroundColor = "#2e9e5b";
    } else if (pop > 25) {
      barraPopularidade.style.backgroundColor = "#e09f1f";
    } else {
      barraPopularidade.style.backgroundColor = "#d63b2f";
    }
  }

  // =========================================================
  // ONDAS E CRIAÇÃO DE LUTADORES DE SUMÔ
  // =========================================================
  function sortearPedido() {
    const indice = Math.floor(Math.random() * PEDIDOS_POSSIVEIS.length);
    return PEDIDOS_POSSIVEIS[indice];
  }

  function prepararOnda(numeroOnda) {
    estado.ondaAtual = numeroOnda;
    estado.lutadoresParaNascer = [];
    estado.timerSpawn = 0.6;

    // Onda 6 é o Boss Final: Grande Yokozuna!
    if (numeroOnda === 6) {
      mostrarFeedback("ONDA FINAL! O Grande Yokozuna chegou! Observe como ele muda de nutriente!", "info");
      estado.lutadoresParaNascer.push({
        isBoss: true,
        fomeTotal: 9,
        velocidade: 16
      });
      atualizarPainel();
      return;
    }

    const quantidadeClientes = 3 + numeroOnda; // Vai de 4 até 8 lutadores
    const velocidadeBase = 24 + numeroOnda * 4;
    const fomeBase = numeroOnda >= 3 ? 2 : 1;

    for (let i = 0; i < quantidadeClientes; i++) {
      const fomeExtra = numeroOnda >= 5 && i % 2 === 0 ? 1 : 0;
      estado.lutadoresParaNascer.push({
        isBoss: false,
        fomeTotal: fomeBase + fomeExtra,
        velocidade: velocidadeBase + Math.random() * 6
      });
    }

    mostrarFeedback("Onda " + numeroOnda + " começou! Sirva todos com empatia e rapidez.", "info");
    atualizarPainel();
  }

  function criarLutador(config) {
    const pedido = sortearPedido();
    const pistasY = [195, 275, 355];
    const pistaY = config.isBoss
      ? 275
      : pistasY[Math.floor(Math.random() * pistasY.length)];

    estado.lutadores.push({
      x: canvas.width + 60,
      y: pistaY,
      raio: config.isBoss ? 56 : 34,
      isBoss: config.isBoss,
      nome: config.isBoss ? "Grande Yokozuna" : "Lutador",
      pedidoTipo: pedido.tipo,
      pedidoFala: pedido.fala,
      fomeRestante: config.fomeTotal,
      fomeMaxima: config.fomeTotal,
      velocidade: config.velocidade,
      errosRecebidos: 0, // 3 erros = vai embora bravo e tira popularidade
      tempoEsperandoBalcao: 0,
      limiteEsperaBalcao: config.isBoss ? 9 : 5.5,
      piscarDano: 0,
      escalaFeliz: 0
    });
  }

  // =========================================================
  // DISPARO DA MINIGUN DE ESFIRRAS
  // =========================================================
  function dispararEsfirra(agoraMs) {
    if (agoraMs - estado.tempoUltimoTiro < estado.intervaloTiroMs) return;
    estado.tempoUltimoTiro = agoraMs;

    const origemX = CHEF_X + 46;
    const origemY = CHEF_Y - 6;
    const angulo = Math.atan2(estado.miraY - origemY, estado.miraX - origemX);
    const velocidadeProjetil = 560;

    estado.esfirras.push({
      x: origemX,
      y: origemY,
      vx: Math.cos(angulo) * velocidadeProjetil,
      vy: Math.sin(angulo) * velocidadeProjetil,
      tipo: estado.recheioAtual,
      raio: 11,
      rotacao: 0
    });
  }

  function criarParticulas(x, y, cor, quantidade) {
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = reduzido ? 3 : quantidade;

    for (let i = 0; i < total; i++) {
      const angulo = (Math.PI * 2 * i) / total + Math.random() * 0.4;
      const vel = 40 + Math.random() * 90;
      estado.particulas.push({
        x: x,
        y: y,
        vx: Math.cos(angulo) * vel,
        vy: Math.sin(angulo) * vel,
        vida: 0.45,
        cor: cor
      });
    }
  }

  // =========================================================
  // INÍCIO E FIM DE JOGO
  // =========================================================
  function iniciarJogo() {
    estado.jogando = true;
    estado.ondaAtual = 1;
    estado.pontos = 0;
    estado.popularidade = 100;
    estado.esfirras = [];
    estado.lutadores = [];
    estado.particulas = [];
    estado.atirando = false;
    estado.tempoInicioPartida = performance.now();
    estado.ultimoFrame = performance.now();

    selecionarRecheio("proteina");
    overlayTela.classList.add("oculto");
    prepararOnda(1);
    enviarAlturaPortal();
  }

  function finalizarJogo(vitoria) {
    estado.jogando = false;
    estado.atirando = false;
    const tempoMs = Math.round(performance.now() - estado.tempoInicioPartida);

    overlayTela.classList.remove("oculto");
    if (vitoria) {
      overlayTitulo.textContent = "Vitória! Parque Alimentado!";
      overlayDescricao.textContent =
        "Parabéns! Você alimentou todos os lutadores e até o Grande Yokozuna com os nutrientes certos! " +
        "Pontuação final: " + estado.pontos + " pontos (Visual: " + obterNivelChefAtual().titulo + ").";
    } else {
      overlayTitulo.textContent = "Fim de Jogo — Popularidade Zerada";
      overlayDescricao.textContent =
        "Os clientes ficaram esperando ou receberam muitos recheios errados. " +
        "Você fez " + estado.pontos + " pontos na Onda " + estado.ondaAtual + ". Tente novamente!";
    }

    btnIniciar.textContent = "Jogar Novamente";

    notificarPortal({
      type: "vrgame:finish",
      score: estado.pontos,
      maxScore: estado.maxScoreEstimado,
      timeMs: tempoMs,
      detail: {
        jogo: "esfirrasclear",
        vitoria: vitoria,
        ondaAlcancada: estado.ondaAtual
      }
    });
    enviarAlturaPortal();
  }

  // =========================================================
  // ATUALIZAÇÃO DA LÓGICA A CADA FRAME
  // =========================================================
  function atualizar(dt, agoraMs) {
    if (!estado.jogando) return;

    // Dispara continuamente enquanto o jogador segura o clique/toque
    if (estado.atirando) {
      dispararEsfirra(agoraMs);
    }

    // Controla chegada de novos lutadores na onda atual
    if (estado.lutadoresParaNascer.length > 0) {
      estado.timerSpawn -= dt;
      if (estado.timerSpawn <= 0) {
        const proximo = estado.lutadoresParaNascer.shift();
        criarLutador(proximo);
        estado.timerSpawn = proximo.isBoss ? 2.5 : Math.max(1.3, 2.7 - estado.ondaAtual * 0.22);
      }
    } else if (estado.lutadores.length === 0) {
      // Todos os lutadores da onda foram alimentados!
      if (estado.ondaAtual < estado.totalOndas) {
        prepararOnda(estado.ondaAtual + 1);
      } else {
        finalizarJogo(true);
        return;
      }
    }

    // Atualiza esfirras lançadas
    for (let i = estado.esfirras.length - 1; i >= 0; i--) {
      const esf = estado.esfirras[i];
      esf.x += esf.vx * dt;
      esf.y += esf.vy * dt;
      esf.rotacao += 8 * dt;

      if (esf.x > canvas.width + 30 || esf.y < 80 || esf.y > canvas.height + 30) {
        estado.esfirras.splice(i, 1);
        continue;
      }

      // Verifica colisão da esfirra com algum lutador
      for (let j = estado.lutadores.length - 1; j >= 0; j--) {
        const lut = estado.lutadores[j];
        const dx = esf.x - lut.x;
        const dy = esf.y - lut.y;
        const distancia = Math.hypot(dx, dy);

        if (distancia < esf.raio + lut.raio) {
          estado.esfirras.splice(i, 1);
          processarAcertoEsfirra(lut, j, esf.tipo);
          break;
        }
      }
    }

    // Atualiza movimento e paciência dos lutadores
    for (let j = estado.lutadores.length - 1; j >= 0; j--) {
      const lut = estado.lutadores[j];
      const limiteBalcao = BALCAO_X + lut.raio + 16;

      if (lut.piscarDano > 0) lut.piscarDano -= dt;
      if (lut.escalaFeliz > 0) lut.escalaFeliz -= dt;

      if (lut.x > limiteBalcao) {
        lut.x -= lut.velocidade * dt;
      } else {
        // Chegou no balcão e está esperando!
        lut.tempoEsperandoBalcao += dt;
        if (lut.tempoEsperandoBalcao >= lut.limiteEsperaBalcao) {
          lut.tempoEsperandoBalcao = 0;
          estado.popularidade -= lut.isBoss ? 25 : 15;
          mostrarFeedback(
            "Um lutador esperou demais no balcão! Você perdeu popularidade.",
            "erro"
          );
          atualizarPainel();

          if (estado.popularidade <= 0) {
            finalizarJogo(false);
            return;
          }
        }
      }
    }

    // Atualiza partículas visuais
    for (let k = estado.particulas.length - 1; k >= 0; k--) {
      const p = estado.particulas[k];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vida -= dt;
      if (p.vida <= 0) {
        estado.particulas.splice(k, 1);
      }
    }
  }

  function processarAcertoEsfirra(lutador, indiceLutador, tipoEsfirra) {
    const infoRecheio = RECHEIOS[tipoEsfirra];

    if (tipoEsfirra === lutador.pedidoTipo) {
      // ACERTOU O NUTRIENTE!
      lutador.fomeRestante -= 1;
      lutador.escalaFeliz = 0.25;
      estado.pontos += lutador.isBoss ? 35 : 25;
      criarParticulas(lutador.x, lutador.y, infoRecheio.corRecheio, 10);

      if (lutador.fomeRestante <= 0) {
        // Lutador totalmente saciado!
        estado.pontos += lutador.isBoss ? 150 : 30;
        estado.popularidade = Math.min(100, estado.popularidade + 6);
        estado.lutadores.splice(indiceLutador, 1);
        mostrarFeedback(infoRecheio.dicaAcerto + " Cliente satisfeito (+Popularidade)!", "acerto");
      } else {
        // Boss ou lutador com mais fome troca o pedido para testar atenção do jogador
        const novoPedido = sortearPedido();
        lutador.pedidoTipo = novoPedido.tipo;
        lutador.pedidoFala = novoPedido.fala;
        mostrarFeedback(infoRecheio.dicaAcerto, "acerto");
      }
    } else {
      // ERROU O NUTRIENTE!
      lutador.errosRecebidos += 1;
      lutador.piscarDano = 0.35;
      criarParticulas(lutador.x, lutador.y, "#555555", 6);

      if (lutador.errosRecebidos >= 3) {
        // 3 erros = lutador vai embora bravo e tira popularidade
        estado.lutadores.splice(indiceLutador, 1);
        estado.popularidade -= 20;
        mostrarFeedback(
          "Você errou 3 vezes o recheio! O lutador foi embora com fome (-Popularidade).",
          "erro"
        );
      } else {
        mostrarFeedback(
          infoRecheio.dicaErro + " (Erro " + lutador.errosRecebidos + "/3)",
          "erro"
        );
      }
    }

    atualizarPainel();

    if (estado.popularidade <= 0) {
      finalizarJogo(false);
    }
  }

  // =========================================================
  // DESENHO DO PARQUE JAPONÊS E DOS PERSONAGENS NO CANVAS
  // =========================================================
  function desenharCenarioParque() {
    const w = canvas.width;
    const h = canvas.height;

    // Céu do parque (muda conforme tema claro ou escuro)
    ctx.fillStyle = estado.temaEscuro ? "#1d273b" : "#bce3fa";
    ctx.fillRect(0, 0, w, 165);

    // Monte distante estilizado
    ctx.fillStyle = estado.temaEscuro ? "#2c3954" : "#8fb3c9";
    ctx.beginPath();
    ctx.moveTo(480, 165);
    ctx.lineTo(660, 45);
    ctx.lineTo(840, 165);
    ctx.closePath();
    ctx.fill();

    // Neve no topo do monte
    ctx.fillStyle = estado.temaEscuro ? "#cfd8ea" : "#ffffff";
    ctx.beginPath();
    ctx.moveTo(660, 45);
    ctx.lineTo(618, 74);
    ctx.lineTo(645, 68);
    ctx.lineTo(660, 78);
    ctx.lineTo(678, 67);
    ctx.lineTo(702, 74);
    ctx.closePath();
    ctx.fill();

    // Gramado do parque japonês
    ctx.fillStyle = estado.temaEscuro ? "#23422e" : "#7ec850";
    ctx.fillRect(0, 155, w, h - 155);

    // Caminho de pedra onde os lutadores caminham
    ctx.fillStyle = estado.temaEscuro ? "#3a3f4b" : "#dfd3be";
    ctx.fillRect(BALCAO_X, 165, w - BALCAO_X, 240);

    // Árvores de cerejeira (Sakura) ao fundo
    desenharCerejeira(270, 155);
    desenharCerejeira(510, 155);
    desenharCerejeira(820, 155);

    // Portal Torii decorativo no parque
    desenharTorii(400, 162);

    // Balcão de madeira da lanchonete de esfirras
    ctx.fillStyle = "#8c4a27";
    ctx.fillRect(10, 145, BALCAO_X - 10, 275);
    ctx.fillStyle = "#b86b35";
    ctx.fillRect(BALCAO_X - 18, 140, 22, 285);

    // Toldo japonês acima do balcão
    ctx.fillStyle = "#c83e37";
    ctx.fillRect(6, 115, BALCAO_X + 12, 32);
    ctx.fillStyle = "#fff8e7";
    for (let x = 14; x < BALCAO_X; x += 28) {
      ctx.fillRect(x, 115, 14, 32);
    }
  }

  function desenharCerejeira(x, y) {
    ctx.fillStyle = "#5c3a21";
    ctx.fillRect(x - 7, y - 55, 14, 55);

    ctx.fillStyle = estado.temaEscuro ? "#c96b8b" : "#ff9ebb";
    ctx.beginPath();
    ctx.arc(x, y - 68, 34, 0, Math.PI * 2);
    ctx.arc(x - 24, y - 55, 24, 0, Math.PI * 2);
    ctx.arc(x + 24, y - 55, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  function desenharTorii(x, y) {
    ctx.fillStyle = "#c83e37";
    ctx.fillRect(x - 28, y - 56, 8, 56);
    ctx.fillRect(x + 20, y - 56, 8, 56);
    ctx.fillRect(x - 38, y - 62, 76, 8);
    ctx.fillRect(x - 32, y - 46, 64, 6);
  }

  function desenharChefEMinigun() {
    const nivel = obterNivelChefAtual();

    // Corpo do Chef
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(CHEF_X, CHEF_Y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#333333";
    ctx.stroke();

    // Faixa na cintura (muda de cor conforme evolução)
    ctx.fillStyle = nivel.corFaixa;
    ctx.fillRect(CHEF_X - 24, CHEF_Y + 4, 48, 8);

    // Cabeça do Chef
    ctx.fillStyle = "#f5cba7";
    ctx.beginPath();
    ctx.arc(CHEF_X, CHEF_Y - 34, 17, 0, Math.PI * 2);
    ctx.fill();

    // Chapéu de Chef (evolui com os pontos)
    ctx.fillStyle = nivel.corChapéu;
    ctx.fillRect(CHEF_X - 15, CHEF_Y - 58, 30, 14);
    ctx.beginPath();
    ctx.arc(CHEF_X - 8, CHEF_Y - 60, 10, 0, Math.PI * 2);
    ctx.arc(CHEF_X + 8, CHEF_Y - 60, 10, 0, Math.PI * 2);
    ctx.arc(CHEF_X, CHEF_Y - 64, 11, 0, Math.PI * 2);
    ctx.fill();

    if (nivel.dourado) {
      ctx.strokeStyle = "#d48c1c";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Lançadora giratória de esfirras apontando para a mira
    const origemX = CHEF_X + 20;
    const origemY = CHEF_Y - 6;
    const angulo = Math.atan2(estado.miraY - origemY, estado.miraX - origemX);
    const recheioInfo = RECHEIOS[estado.recheioAtual];

    ctx.save();
    ctx.translate(origemX, origemY);
    ctx.rotate(angulo);

    // Tambor e canos da lançadora
    ctx.fillStyle = "#374151";
    ctx.fillRect(0, -12, 36, 24);
    ctx.fillStyle = recheioInfo.corRecheio;
    ctx.fillRect(8, -8, 18, 16);
    ctx.fillStyle = "#111827";
    ctx.fillRect(36, -10, 12, 6);
    ctx.fillRect(36, 4, 12, 6);

    ctx.restore();
  }

  function desenharLutador(lut) {
    const infoPedido = RECHEIOS[lut.pedidoTipo];
    const escala = lut.escalaFeliz > 0 ? 1.08 : 1;

    ctx.save();
    ctx.translate(lut.x, lut.y);
    ctx.scale(escala, escala);

    // Sombra no chão
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.ellipse(0, lut.raio - 2, lut.raio * 0.9, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Corpo do lutador de sumô
    ctx.fillStyle = lut.piscarDano > 0 ? "#ff8a80" : "#f3c19d";
    ctx.beginPath();
    ctx.arc(0, 0, lut.raio, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = lut.isBoss ? 4 : 2.5;
    ctx.strokeStyle = lut.isBoss ? "#d48c1c" : "#5c3a21";
    ctx.stroke();

    // Mawashi (faixa tradicional de sumô)
    ctx.fillStyle = lut.isBoss ? "#7b1fa2" : "#1f3a60";
    ctx.fillRect(-lut.raio * 0.88, 2, lut.raio * 1.76, lut.raio * 0.42);

    // Cabeça e coque tradicional (Chonmage)
    const cabecaY = -lut.raio - 10;
    ctx.fillStyle = "#f3c19d";
    ctx.beginPath();
    ctx.arc(0, cabecaY, lut.isBoss ? 20 : 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1c1c1c";
    ctx.beginPath();
    ctx.arc(0, cabecaY - (lut.isBoss ? 18 : 13), lut.isBoss ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();

    // Coroa se for o Boss Grande Yokozuna
    if (lut.isBoss) {
      ctx.fillStyle = "#ffd700";
      ctx.beginPath();
      ctx.moveTo(-14, cabecaY - 22);
      ctx.lineTo(-7, cabecaY - 34);
      ctx.lineTo(0, cabecaY - 24);
      ctx.lineTo(7, cabecaY - 34);
      ctx.lineTo(14, cabecaY - 22);
      ctx.closePath();
      ctx.fill();
    }

    // Balão indicando o nutriente que ele precisa
    const balaoY = cabecaY - (lut.isBoss ? 56 : 44);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = infoPedido.corRecheio;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-64, balaoY - 16, 128, 30, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = infoPedido.corRecheio;
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("[" + infoPedido.tecla + "] " + infoPedido.nutriente, 0, balaoY + 3);

    // Barra de fome restante do lutador
    const larguraBarra = lut.isBoss ? 96 : 54;
    const proporcaoFome = Math.max(0, lut.fomeRestante / lut.fomeMaxima);
    ctx.fillStyle = "#333333";
    ctx.fillRect(-larguraBarra / 2, lut.raio + 8, larguraBarra, 7);
    ctx.fillStyle = infoPedido.corRecheio;
    ctx.fillRect(-larguraBarra / 2, lut.raio + 8, larguraBarra * proporcaoFome, 7);

    // Indicador de erros (bolinhas vermelhas se já errou o recheio nele)
    for (let e = 0; e < lut.errosRecebidos; e++) {
      ctx.fillStyle = "#d63b2f";
      ctx.beginPath();
      ctx.arc(-12 + e * 12, lut.raio + 22, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function desenharEsfirra(esf) {
    const info = RECHEIOS[esf.tipo];
    ctx.save();
    ctx.translate(esf.x, esf.y);
    ctx.rotate(esf.rotacao);

    // Massa triangular da esfirra
    ctx.fillStyle = info.corMassa;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(12, 10);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();

    // Recheio colorido no centro
    ctx.fillStyle = info.corRecheio;
    ctx.beginPath();
    ctx.arc(0, 2, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function desenharMira() {
    if (!estado.jogando) return;
    const info = RECHEIOS[estado.recheioAtual];

    ctx.save();
    ctx.strokeStyle = info.corRecheio;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(estado.miraX, estado.miraY, 16, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(estado.miraX - 22, estado.miraY);
    ctx.lineTo(estado.miraX + 22, estado.miraY);
    ctx.moveTo(estado.miraX, estado.miraY - 22);
    ctx.lineTo(estado.miraX, estado.miraY + 22);
    ctx.stroke();
    ctx.restore();
  }

  function desenharTudo() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    desenharCenarioParque();
    desenharChefEMinigun();

    // Ordena lutadores pela altura Y para dar sensação de profundidade
    const ordenados = estado.lutadores.slice().sort(function (a, b) {
      return a.y - b.y;
    });

    for (let i = 0; i < ordenados.length; i++) {
      desenharLutador(ordenados[i]);
    }

    for (let j = 0; j < estado.esfirras.length; j++) {
      desenharEsfirra(estado.esfirras[j]);
    }

    for (let k = 0; k < estado.particulas.length; k++) {
      const p = estado.particulas[k];
      ctx.fillStyle = p.cor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    desenharMira();
  }

  // Loop principal da animação
  function loopPrincipal(agoraMs) {
    const dt = Math.min(0.05, (agoraMs - estado.ultimoFrame) / 1000);
    estado.ultimoFrame = agoraMs;

    atualizar(dt, agoraMs);
    desenharTudo();

    requestAnimationFrame(loopPrincipal);
  }

  // Inicialização ao abrir a página
  atualizarPainel();
  desenharTudo();
  notificarPortal({ type: "vrgame:ready" });
  enviarAlturaPortal();
  requestAnimationFrame(loopPrincipal);
})();
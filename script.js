// ========== Dados ==========
const CATEGORIAS = {
  suspeitos: ['Dego', 'Lígia', 'Lisa', 'Lourdes', 'Mylene', 'Simone', 'Spirro', 'Tio Marcel', 'Victoria'],
  armas: ['Canivete', 'Corrente', 'Facão', 'Fura-coco', 'Garrafa de V.', 'G. Venenoso', 'Pistola', 'Raquete El.', 'Remédios'],
  comodos: ['Á. de Serviço', 'Cozinha', 'Jardim', 'Piscina', 'Qt. Hóspedes', 'Sala de Estar', 'Seg. Andar', 'Suíte Master', 'Varanda']
};

// Mensagem exibida quando já existe um marcador preto na categoria
const MENSAGENS_PRETO = {
  suspeitos: 'Você já tem um Suspeito confirmado, desmarque-o para poder selecionar outro',
  armas: 'Você já tem uma Arma confirmada, desmarque-a para poder selecionar outra',
  comodos: 'Você já tem um Cômodo confirmado, desmarque-o para poder selecionar outro'
};

// ========== Estado ==========
// Guarda o que está marcado. A chave é "categoria:nome" e o valor é 'dourado' ou 'preto'.
// Se um item não aparece aqui, ele não tem marcador.
const estado = {
  marcadores: {},
  comentarios: {}
};

// ========== Salvamento no navegador ==========
const CHAVE_STORAGE = 'qmsw-bloco-de-notas';

// Grava o estado atual no navegador
function salvarEstado() {
  try {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(estado));
  } catch (erro) {
    // Se o navegador bloquear o armazenamento, a página continua funcionando, só não salva
  }
}

// Lê o que foi salvo e devolve para o estado
function carregarEstado() {
  try {
    const salvo = localStorage.getItem(CHAVE_STORAGE);
    if (!salvo) return;

    const dados = JSON.parse(salvo);
    estado.marcadores = dados.marcadores || {};
    estado.comentarios = dados.comentarios || {};
  } catch (erro) {
    // Se o conteúdo salvo estiver corrompido, ignora e começa do zero
  }
}

// Precisa rodar ANTES de montar as faixas, para elas já nascerem com o que foi salvo
carregarEstado();

// ========== Aviso ==========
const aviso = document.getElementById('aviso');
let temporizadorAviso;

function mostrarAviso(texto) {
  aviso.textContent = texto;
  aviso.classList.add('visivel');

  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(function () {
    aviso.classList.remove('visivel');
  }, 3500);
}

// ========== Montagem das faixas ==========
function criarFaixa(categoria, nome) {
  const faixa = document.createElement('li');
  faixa.className = 'faixa';
  faixa.dataset.chave = categoria + ':' + nome;

  faixa.innerHTML = `
    <span class="faixa-nome">${nome}</span>

    <div class="faixa-controles">
      <div class="marcadores">
        <button class="marcador dourado" type="button" aria-label="Marcador dourado de ${nome}">
          <svg viewBox="0 0 18.8 14.32"><use href="#icone-caixa"/></svg>
        </button>
        <button class="marcador preto" type="button" aria-label="Marcador preto de ${nome}">
          <svg viewBox="0 0 18.8 14.32"><use href="#icone-caixa"/></svg>
        </button>
      </div>

      <div class="comentario">
        <button class="comentario-botao" type="button" aria-label="Comentário de ${nome}" aria-expanded="false">
          <svg viewBox="0 0 43.77 38.89"><use href="#icone-comentario"/></svg>
        </button>
        <textarea class="comentario-caixa" aria-label="Escrever comentário sobre ${nome}" placeholder="Escreva sua anotação..."></textarea>
      </div>
    </div>
  `;

  // Preenche a caixa de comentário com o texto salvo (se houver)
  faixa.querySelector('.comentario-caixa').value = estado.comentarios[faixa.dataset.chave] || '';

  atualizarFaixa(faixa);
  return faixa;
}

document.querySelectorAll('.categoria').forEach(function (secao) {
  const lista = secao.querySelector('.lista');
  const categoria = secao.dataset.categoria;

  CATEGORIAS[categoria].forEach(function (nome) {
    lista.appendChild(criarFaixa(categoria, nome));
  });
});

// ========== Marcadores ==========
// Faz a aparência da faixa refletir o que está no estado
function atualizarFaixa(faixa) {
  const marcado = estado.marcadores[faixa.dataset.chave];
  const dourado = faixa.querySelector('.marcador.dourado');
  const preto = faixa.querySelector('.marcador.preto');

  dourado.classList.toggle('marcado', marcado === 'dourado');
  preto.classList.toggle('marcado', marcado === 'preto');

  dourado.setAttribute('aria-pressed', marcado === 'dourado');
  preto.setAttribute('aria-pressed', marcado === 'preto');
}

// Aplica as regras quando um marcador é clicado
function alternarMarcador(secao, faixa, tipo) {
  const chave = faixa.dataset.chave;
  const atual = estado.marcadores[chave];

  // Regra 1: clicou num marcador que já estava marcado -> desmarca
  if (atual === tipo) {
    delete estado.marcadores[chave];
    atualizarFaixa(faixa);
    salvarEstado();
    return;
  }

  // Regra 2: só um preto por categoria
  if (tipo === 'preto') {
    const faixas = Array.from(secao.querySelectorAll('.faixa'));
    const jaTemPreto = faixas.some(function (outra) {
      return estado.marcadores[outra.dataset.chave] === 'preto';
    });

    if (jaTemPreto) {
      mostrarAviso(MENSAGENS_PRETO[secao.dataset.categoria]);
      return;
    }
  }

  // Passou pelas regras -> marca (se havia o outro marcador, ele é substituído)
  estado.marcadores[chave] = tipo;
  atualizarFaixa(faixa);
  salvarEstado();
}

// ========== Comentários ==========
// Faz a caixa crescer conforme o texto
function ajustarAltura(caixa) {
  caixa.style.height = 'auto';
  // scrollHeight não inclui a borda, por isso somamos a diferença
  caixa.style.height = (caixa.scrollHeight + caixa.offsetHeight - caixa.clientHeight) + 'px';
}

// Fecha todas as caixas de comentário abertas
function fecharComentarios() {
  document.querySelectorAll('.comentario.aberto').forEach(function (comentario) {
    comentario.classList.remove('aberto');
    comentario.querySelector('.comentario-botao').setAttribute('aria-expanded', 'false');
  });
}

// Abre a caixa de um item
function abrirComentario(comentario) {
  const botao = comentario.querySelector('.comentario-botao');
  const caixa = comentario.querySelector('.comentario-caixa');

  comentario.classList.add('aberto');
  botao.setAttribute('aria-expanded', 'true');

  ajustarAltura(caixa);
  caixa.focus();
}

// ========== Menu de opções ==========
const menu = document.getElementById('menu-opcoes');
const botaoOpcoes = document.querySelector('.opcoes');

function abrirMenu() {
  menu.classList.add('aberto');
  botaoOpcoes.setAttribute('aria-expanded', 'true');
}

function fecharMenu() {
  menu.classList.remove('aberto');
  botaoOpcoes.setAttribute('aria-expanded', 'false');
}

// Apaga todos os marcadores e comentários (pede confirmação antes)
function limparAnotacoes() {
  const confirmou = window.confirm('Limpar todas as anotações? Os marcadores e comentários serão apagados e isso não pode ser desfeito.');
  if (!confirmou) return;

  fecharComentarios();

  estado.marcadores = {};
  estado.comentarios = {};
  salvarEstado();

  document.querySelectorAll('.faixa').forEach(function (faixa) {
    faixa.querySelector('.comentario-caixa').value = '';
    atualizarFaixa(faixa);
  });
}

// ========== Ajuda das categorias ==========
// Fecha todas as mensagens de ajuda abertas
function fecharAjudas() {
  document.querySelectorAll('.ajuda-caixa.aberta').forEach(function (caixa) {
    caixa.classList.remove('aberta');
  });

  document.querySelectorAll('.ajuda-botao').forEach(function (botao) {
    botao.setAttribute('aria-expanded', 'false');
  });
}

// Abre a mensagem da categoria cujo botão foi clicado
function abrirAjuda(botao) {
  const caixa = botao.closest('.categoria-cabecalho').querySelector('.ajuda-caixa');

  caixa.classList.add('aberta');
  botao.setAttribute('aria-expanded', 'true');
}

// ========== Eventos ==========
const bloco = document.querySelector('.bloco');

// Um único ouvinte de cliques para a página toda
document.addEventListener('click', function (evento) {
  // Clique dentro da caixa de texto: não faz nada (o usuário está digitando)
  if (evento.target.closest('.comentario-caixa')) return;
    // Clique no ícone de interrogação: abre a ajuda (ou fecha, se já estava aberta)
  const botaoAjuda = evento.target.closest('.ajuda-botao');
  if (botaoAjuda) {
    const estavaAberta = botaoAjuda.getAttribute('aria-expanded') === 'true';

    fecharAjudas();
    fecharComentarios();
    fecharMenu();
    if (!estavaAberta) {
      abrirAjuda(botaoAjuda);
    }
    return;
  }

  // Qualquer outro clique fecha a ajuda aberta
  fecharAjudas();

  // Clique no botão de opções: fecha comentários e alterna o menu
  if (evento.target.closest('.opcoes')) {
    const estavaAberto = menu.classList.contains('aberto');

    fecharComentarios();
    fecharMenu();
    if (!estavaAberto) {
      abrirMenu();
    }
    return;
  }

  // Qualquer outro clique fecha o menu
  fecharMenu();

  // "Limpar Anotações"
  if (evento.target.closest('#limpar-anotacoes')) {
    limparAnotacoes();
    return;
  }

  // "Manual do Jogo": o link abre normalmente, não precisamos fazer mais nada
  if (evento.target.closest('.menu-item')) return;

  // Clique em um marcador: fecha o comentário aberto e aplica a regra do marcador
  const marcador = evento.target.closest('.marcador');
  if (marcador) {
    fecharComentarios();

    const faixa = marcador.closest('.faixa');
    const secao = marcador.closest('.categoria');
    const tipo = marcador.classList.contains('preto') ? 'preto' : 'dourado';

    alternarMarcador(secao, faixa, tipo);
    return;
  }

  // Clique em um balão: fecha o que estava aberto e abre o deste item
  // (se o clicado já era o aberto, ele só fecha)
  const botaoComentario = evento.target.closest('.comentario-botao');
  if (botaoComentario) {
    const comentario = botaoComentario.closest('.comentario');
    const estavaAberto = comentario.classList.contains('aberto');

    fecharComentarios();
    if (!estavaAberto) {
      abrirComentario(comentario);
    }
    return;
  }

  // Clique em qualquer outro lugar: fecha o comentário aberto
  fecharComentarios();
});

// Digitação em qualquer caixa de comentário
bloco.addEventListener('input', function (evento) {
  const caixa = evento.target.closest('.comentario-caixa');
  if (!caixa) return;

  ajustarAltura(caixa);

  const chave = caixa.closest('.faixa').dataset.chave;
  if (caixa.value) {
    estado.comentarios[chave] = caixa.value;
  } else {
    delete estado.comentarios[chave];
  }

  salvarEstado();
});
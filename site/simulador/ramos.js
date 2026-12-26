/* =========================================================
   RAMOS.JS: o "cardápio" do simulador
   ---------------------------------------------------------
   Cada ramo (tipo de negócio) é um bloco aqui dentro.
   O simulador.js lê esta lista e monta sozinho:
     - o botão do ramo no passo 2;
     - as combinações de cores do passo 3;
     - todos os textos, serviços e fotos da prévia.

   COMO ADICIONAR UM RAMO NOVO (ex.: clínica):
     1. Copie um bloco inteiro (da chave { até a } com vírgula).
     2. Troque o nome da chave (ex.: clinica) e os textos.
     3. Coloque as fotos em simulador/img/ e anote no CREDITOS.txt.
     Pronto: o botão aparece sozinho, sem mexer no resto do código.

   CAMPOS DE CADA RAMO
     nome, icone ........ como aparece no botão do passo 2
     estilo ............. 'serifa' (elegante) ou 'grotesca' (forte, moderna):
                          muda a letra dos títulos da prévia
     paletas ............ combinações prontas: principal (blocos) e destaque (botões)
     menu ............... os 3 itens do menu da prévia
     abertura ........... foto grande, frases e botões do começo
     faixa .............. palavras da faixa que corre na horizontal
     sobre, diferenciais  texto de apresentação e 3 pontos fortes (sem números inventados)
     servicos, passos ... cartões de serviço e etapas do atendimento
     galeria ............ 4 fotos
     depoimento ......... SEMPRE com selo de exemplo
     perguntas .......... perguntas frequentes (abrem e fecham)
     horarios ........... horário de atendimento de exemplo
     contato ............ chamada final

   Nos textos, {nome} vira o nome da empresa e {cidade} vira a cidade
   que a pessoa digitou. A troca é feita com textContent (seguro).

   Fotos: Pexels, licença livre para uso comercial (img/CREDITOS.txt).
   As de contabilidade são as mesmas do modelo de contador (../img/cine/CREDITOS.txt).
   ========================================================= */

window.RAMOS = {

  /* ===================== MÓVEIS PLANEJADOS ===================== */
  moveis: {
    nome: 'Móveis planejados',
    icone: '▦',
    estilo: 'serifa',
    paletas: [
      { nome: 'Nogueira',        principal: '#2f241d', destaque: '#c89b6d' },
      { nome: 'Oliva',           principal: '#2d3a2b', destaque: '#d2b98a' },
      { nome: 'Grafite e cobre', principal: '#1f2428', destaque: '#c8763f' },
      { nome: 'Petróleo',        principal: '#14343b', destaque: '#e3b46b' },
      { nome: 'Vinho',           principal: '#3c1a22', destaque: '#e0ab9b' }
    ],
    menu: ['Ambientes', 'Projetos', 'Contato'],
    abertura: {
      foto: 'img/abertura.webp',
      alt: 'Cozinha planejada com ilha de madeira e armários claros',
      chamada: 'Móveis planejados em {cidade}',
      frase: 'Cozinhas, closets e ambientes desenhados para o jeito que você vive. Do projeto 3D à montagem.',
      botao: 'Pedir orçamento',
      botao2: 'Ver projetos',
      botaoTopo: 'Orçamento'
    },
    faixa: ['Cozinhas', 'Closets', 'Dormitórios', 'Home office', 'Banheiros', 'Salas', 'Lavanderias'],
    sobre: '{nome} transforma medidas em ambientes que duram. Atendemos {cidade} e região com projeto, produção e montagem.',
    diferenciais: [
      { titulo: 'Projeto 3D', texto: 'Você vê o ambiente pronto antes de qualquer corte.' },
      { titulo: 'Medição no local', texto: 'Cada centímetro conferido na sua casa.' },
      { titulo: 'Montagem própria', texto: 'A mesma equipe do projeto entrega e monta.' }
    ],
    servicosRotulo: 'Ambientes',
    servicosTitulo: 'O que a {nome} faz',
    servicos: [
      { titulo: 'Cozinhas', texto: 'Ilhas, bancadas e armários pensados para cozinhar com espaço.', foto: 'img/cozinha.webp', alt: 'Cozinha planejada com armários de madeira' },
      { titulo: 'Closets', texto: 'Cada peça no lugar, com iluminação embutida e portas sob medida.', foto: 'img/closet.webp', alt: 'Closet de madeira com prateleiras iluminadas' },
      { titulo: 'Dormitórios', texto: 'Cabeceiras, painéis e guarda-roupas que aproveitam cada parede.', foto: 'img/dormitorio.webp', alt: 'Dormitório com cabeceira de madeira e parede azul' },
      { titulo: 'Home office', texto: 'Bancada, prateleiras e organização para trabalhar bem em casa.', foto: 'img/home-office.webp', alt: 'Home office planejado com bancada e prateleiras de madeira' }
    ],
    passosTitulo: 'Do primeiro contato à montagem',
    passos: [
      { titulo: 'Conversa', texto: 'Você conta o que precisa pelo WhatsApp.' },
      { titulo: 'Medição', texto: 'Visitamos o ambiente e tiramos as medidas.' },
      { titulo: 'Projeto 3D', texto: 'Você aprova cada detalhe antes da produção.' },
      { titulo: 'Montagem', texto: 'Entregamos e montamos tudo, com a casa limpa.' }
    ],
    galeriaRotulo: 'Portfólio',
    galeriaTitulo: 'Projetos',
    galeria: [
      { foto: 'img/galeria-3.webp', alt: 'Closet com painéis de madeira escura e iluminação', legenda: 'Closet' },
      { foto: 'img/galeria-1.webp', alt: 'Closet moderno com estrutura preta e prateleiras de madeira', legenda: 'Closet' },
      { foto: 'img/cozinha.webp',   alt: 'Cozinha com armários de madeira e bancada escura', legenda: 'Cozinha' },
      { foto: 'img/galeria-2.webp', alt: 'Closet com prateleiras de madeira e luz embutida', legenda: 'Closet' }
    ],
    depoimento: {
      selo: 'Depoimento de exemplo',
      texto: 'A cozinha ficou exatamente como no projeto 3D. Prazo cumprido e montagem caprichada do começo ao fim.',
      autor: 'Cliente de exemplo',
      detalhe: 'Cozinha planejada',
      nota: 'Texto ilustrativo. No seu site entram avaliações reais dos seus clientes.'
    },
    perguntas: [
      { p: 'Quanto tempo leva do projeto à montagem?', r: 'Depende do tamanho do ambiente. O prazo combinado fica escrito no contrato, antes de começar.' },
      { p: 'Vocês fazem o projeto 3D antes de fechar?', r: 'Sim. Você vê o ambiente pronto, ajusta o que quiser e só depois aprova a produção.' },
      { p: 'Atendem fora de {cidade}?', r: 'Atendemos {cidade} e cidades da região. Mande sua localização pelo WhatsApp.' },
      { p: 'Dá para parcelar?', r: 'Sim, com condições combinadas na proposta.' }
    ],
    horarios: [['Segunda a sexta', '8h às 18h'], ['Sábado', '8h às 12h'], ['Showroom', 'com hora marcada']],
    contato: {
      titulo: 'Vamos projetar o seu ambiente?',
      texto: 'Mande as medidas ou uma foto do espaço e receba uma proposta sem compromisso.',
      botao: 'Chamar no WhatsApp'
    }
  },

  /* ===================== OFICINA MECÂNICA ===================== */
  oficina: {
    nome: 'Oficina mecânica',
    icone: '⚙',
    estilo: 'grotesca',
    paletas: [
      { nome: 'Asfalto e laranja', principal: '#18191b', destaque: '#ff6a1a' },
      { nome: 'Azul racing',       principal: '#0f2342', destaque: '#ffd23f' },
      { nome: 'Vermelho pista',    principal: '#1c1414', destaque: '#e63a2e' },
      { nome: 'Verde garagem',     principal: '#16261f', destaque: '#b8e04a' },
      { nome: 'Aço',               principal: '#2a2f36', destaque: '#5ec8f2' }
    ],
    menu: ['Serviços', 'Oficina', 'Contato'],
    abertura: {
      foto: 'img/oficina/abertura.webp',
      alt: 'Mecânico revisando a suspensão de um carro no elevador',
      chamada: 'Oficina mecânica em {cidade}',
      frase: 'Diagnóstico honesto, orçamento antes de mexer e o seu carro de volta no prazo combinado.',
      botao: 'Agendar revisão',
      botao2: 'Ver serviços',
      botaoTopo: 'Agendar'
    },
    faixa: ['Revisão', 'Freios', 'Suspensão', 'Injeção eletrônica', 'Troca de óleo', 'Embreagem', 'Ar-condicionado'],
    sobre: 'Na {nome}, você sabe o que vai ser feito antes de qualquer peça ser trocada. Atendemos {cidade} com transparência do diagnóstico à entrega.',
    diferenciais: [
      { titulo: 'Orçamento antes', texto: 'Nada é feito sem a sua aprovação.' },
      { titulo: 'Peças com garantia', texto: 'Você recebe a nota e a garantia do serviço.' },
      { titulo: 'Fotos do serviço', texto: 'Mandamos fotos pelo WhatsApp durante o reparo.' }
    ],
    servicosRotulo: 'Serviços',
    servicosTitulo: 'O que a {nome} resolve',
    servicos: [
      { titulo: 'Revisão completa', texto: 'Checagem de itens de segurança, fluidos e filtros.', foto: 'img/oficina/motor.webp', alt: 'Mecânico trabalhando no motor de um carro' },
      { titulo: 'Suspensão e freios', texto: 'Amortecedores, pastilhas e discos, com teste no final.', foto: 'img/oficina/suspensao.webp', alt: 'Mecânico com peça de suspensão nas mãos' },
      { titulo: 'Diagnóstico', texto: 'Scanner e teste para achar a causa, não só o sintoma.', foto: 'img/oficina/diagnostico.webp', alt: 'Mecânico avaliando o carro dentro da oficina' },
      { titulo: 'Mecânica geral', texto: 'Motor, embreagem, arrefecimento e o que mais o carro pedir.', foto: 'img/oficina/oficina.webp', alt: 'Carro no elevador em oficina organizada' }
    ],
    passosTitulo: 'Como funciona o atendimento',
    passos: [
      { titulo: 'Agendamento', texto: 'Escolha o melhor horário pelo WhatsApp.' },
      { titulo: 'Diagnóstico', texto: 'Avaliamos o carro e explicamos o que encontramos.' },
      { titulo: 'Aprovação', texto: 'Você recebe o orçamento e decide.' },
      { titulo: 'Entrega', texto: 'Carro pronto, testado e com garantia.' }
    ],
    galeriaRotulo: 'Por dentro',
    galeriaTitulo: 'A oficina',
    galeria: [
      { foto: 'img/oficina/oficina.webp',   alt: 'Oficina ampla com carro no elevador', legenda: 'Estrutura' },
      { foto: 'img/oficina/mecanico.webp',  alt: 'Mecânico sorrindo entre peças de escapamento', legenda: 'Equipe' },
      { foto: 'img/oficina/motor.webp',     alt: 'Motor sendo revisado', legenda: 'Motor' },
      { foto: 'img/oficina/abertura.webp',  alt: 'Revisão embaixo do carro', legenda: 'Suspensão' }
    ],
    depoimento: {
      selo: 'Depoimento de exemplo',
      texto: 'Me mandaram foto da peça gasta antes de trocar. Primeira vez que saio de uma oficina sem dúvida nenhuma.',
      autor: 'Cliente de exemplo',
      detalhe: 'Revisão e freios',
      nota: 'Texto ilustrativo. No seu site entram avaliações reais dos seus clientes.'
    },
    perguntas: [
      { p: 'Preciso agendar?', r: 'É o ideal, assim o carro é atendido no horário. Emergências: chame no WhatsApp.' },
      { p: 'O orçamento é cobrado?', r: 'A avaliação inicial é combinada antes. Nenhum serviço é feito sem a sua aprovação.' },
      { p: 'Os serviços têm garantia?', r: 'Sim. A garantia de peças e mão de obra vem descrita na nota.' },
      { p: 'Atendem todas as marcas?', r: 'Atendemos carros nacionais e importados. Confirme o seu modelo pelo WhatsApp.' }
    ],
    horarios: [['Segunda a sexta', '8h às 18h'], ['Sábado', '8h às 12h'], ['Domingo', 'fechado']],
    contato: {
      titulo: 'Carro fazendo barulho estranho?',
      texto: 'Conte o que está acontecendo e agende um horário. A gente responde rápido.',
      botao: 'Agendar no WhatsApp'
    }
  },

  /* ===================== ADVOCACIA =====================
     Textos sóbrios, sem promessa de resultado e sem tom de venda,
     como pede o Código de Ética da OAB (Provimento 205/2021). */
  advocacia: {
    nome: 'Advocacia',
    icone: '§',
    estilo: 'serifa',
    paletas: [
      { nome: 'Marinho e ouro', principal: '#14213d', destaque: '#c9a961' },
      { nome: 'Bordô',          principal: '#3b1520', destaque: '#d8b48a' },
      { nome: 'Verde inglês',   principal: '#173328', destaque: '#c7b07a' },
      { nome: 'Grafite',        principal: '#22252a', destaque: '#b9a37e' },
      { nome: 'Areia',          principal: '#4a3f35', destaque: '#e2cfa8' }
    ],
    menu: ['Atuação', 'Escritório', 'Contato'],
    abertura: {
      foto: 'img/advocacia/abertura.webp',
      alt: 'Advogado conversando com clientes em escritório',
      chamada: 'Advocacia em {cidade}',
      frase: 'Orientação jurídica clara, com atendimento próximo e acompanhamento em cada etapa do seu caso.',
      botao: 'Agendar conversa',
      botao2: 'Áreas de atuação',
      botaoTopo: 'Agendar'
    },
    faixa: ['Direito Civil', 'Família', 'Trabalhista', 'Previdenciário', 'Consumidor', 'Empresarial', 'Contratos'],
    sobre: '{nome} atende pessoas e empresas de {cidade} e região, com linguagem simples e informação sobre cada passo do processo.',
    diferenciais: [
      { titulo: 'Linguagem clara', texto: 'Você entende o que está acontecendo no seu caso.' },
      { titulo: 'Acompanhamento', texto: 'Atualizações sobre o andamento, sem precisar correr atrás.' },
      { titulo: 'Atendimento online', texto: 'Reuniões por vídeo para quem não pode ir ao escritório.' }
    ],
    servicosRotulo: 'Áreas de atuação',
    servicosTitulo: 'Como {nome} pode ajudar',
    servicos: [
      { titulo: 'Família', texto: 'Divórcio, guarda, pensão e inventário, com cuidado e discrição.', foto: 'img/advocacia/consulta.webp', alt: 'Advogado conversando com um casal' },
      { titulo: 'Trabalhista', texto: 'Orientação a trabalhadores e empresas em questões de trabalho.', foto: 'img/advocacia/atendimento.webp', alt: 'Advogado em atendimento com cliente' },
      { titulo: 'Civil e contratos', texto: 'Elaboração e revisão de contratos, cobranças e indenizações.', foto: 'img/advocacia/reuniao.webp', alt: 'Reunião com documentos sobre a mesa' },
      { titulo: 'Previdenciário', texto: 'Aposentadorias, benefícios e revisões junto ao INSS.', foto: 'img/advocacia/escritorio.webp', alt: 'Advogado explicando documentos a clientes' }
    ],
    passosTitulo: 'Como é o atendimento',
    passos: [
      { titulo: 'Primeiro contato', texto: 'Você explica a situação pelo WhatsApp.' },
      { titulo: 'Reunião', texto: 'Analisamos documentos e o seu caso com calma.' },
      { titulo: 'Orientação', texto: 'Apresentamos caminhos possíveis e honorários.' },
      { titulo: 'Acompanhamento', texto: 'Você recebe notícias a cada movimentação.' }
    ],
    galeriaRotulo: 'O escritório',
    galeriaTitulo: 'Um espaço para conversar com calma',
    galeria: [
      { foto: 'img/advocacia/reuniao.webp',     alt: 'Sala de reunião do escritório', legenda: 'Sala de reunião' },
      { foto: 'img/advocacia/atendimento.webp', alt: 'Atendimento individual', legenda: 'Atendimento' },
      { foto: 'img/advocacia/escritorio.webp',  alt: 'Mesa de trabalho com documentos', legenda: 'Escritório' },
      { foto: 'img/advocacia/consulta.webp',    alt: 'Conversa com clientes', legenda: 'Consulta' }
    ],
    // Advocacia: no lugar de depoimento de cliente, um texto de apresentação do escritório
    depoimento: {
      selo: 'Texto de exemplo',
      texto: 'Cada pessoa que chega até nós traz uma história. Nosso trabalho começa por ouvir com atenção.',
      autor: 'Equipe {nome}',
      detalhe: '{cidade}',
      nota: 'Texto ilustrativo. No seu site, ele é escrito junto com você, dentro das regras da OAB.'
    },
    perguntas: [
      { p: 'A primeira conversa pode ser online?', r: 'Sim. Atendemos por vídeo ou no escritório, como for melhor para você.' },
      { p: 'Quais documentos levar?', r: 'Depende do caso. Ao agendar, enviamos a lista pelo WhatsApp.' },
      { p: 'Como são definidos os honorários?', r: 'Depois de entender o caso, apresentamos a proposta por escrito, seguindo a tabela da OAB.' },
      { p: 'Atendem fora de {cidade}?', r: 'Sim. Com processos eletrônicos, atendemos clientes de outras cidades.' }
    ],
    horarios: [['Segunda a sexta', '9h às 18h'], ['Reuniões', 'com hora marcada'], ['Online', 'por vídeo']],
    contato: {
      titulo: 'Precisa de orientação jurídica?',
      texto: 'Conte brevemente a sua situação e agende uma conversa.',
      botao: 'Falar pelo WhatsApp'
    }
  },

  /* ===================== CONTABILIDADE ===================== */
  contabilidade: {
    nome: 'Contabilidade',
    icone: '∑',
    estilo: 'grotesca',
    paletas: [
      { nome: 'Azul confiança', principal: '#102a43', destaque: '#3ec7a1' },
      { nome: 'Verde balanço',  principal: '#12322b', destaque: '#f2c14e' },
      { nome: 'Grafite e lima', principal: '#1e2124', destaque: '#c6f432' },
      { nome: 'Índigo',         principal: '#1f1d4a', destaque: '#ff9b71' },
      { nome: 'Terracota',      principal: '#3a2219', destaque: '#f0b48a' }
    ],
    menu: ['Serviços', 'Escritório', 'Contato'],
    abertura: {
      foto: '../img/cine/contador/abertura-2.webp',
      alt: 'Calculadora e documentos sobre a mesa do escritório',
      chamada: 'Contabilidade em {cidade}',
      frase: 'Impostos em dia, folha organizada e números que ajudam você a decidir. Sem susto no fim do mês.',
      botao: 'Falar com um contador',
      botao2: 'Ver serviços',
      botaoTopo: 'Fale conosco'
    },
    faixa: ['Abertura de empresa', 'MEI', 'Simples Nacional', 'Folha de pagamento', 'Imposto de Renda', 'Planejamento tributário'],
    sobre: '{nome} cuida da parte burocrática para você cuidar do negócio. Atendemos empresas e profissionais de {cidade} e região.',
    diferenciais: [
      { titulo: 'Tudo no prazo', texto: 'Guias e obrigações enviadas antes do vencimento.' },
      { titulo: 'Atendimento direto', texto: 'Você fala com o contador, não com um robô.' },
      { titulo: '100% digital', texto: 'Documentos e relatórios pelo celular.' }
    ],
    servicosRotulo: 'Serviços',
    servicosTitulo: 'O que a {nome} faz por você',
    servicos: [
      { titulo: 'Abertura de empresa', texto: 'Do CNPJ ao alvará, com o regime de impostos mais adequado.', foto: '../img/cine/contador/abrir-empresa-p.webp', alt: 'Pessoa preenchendo documentos com calculadora' },
      { titulo: 'Impostos e Simples', texto: 'Apuração mensal e guias enviadas no seu WhatsApp.', foto: '../img/cine/contador/imposto-p.webp', alt: 'Relatório financeiro com calculadora' },
      { titulo: 'Folha de pagamento', texto: 'Salários, férias, 13º e eSocial sem dor de cabeça.', foto: '../img/cine/contador/rotina-p.webp', alt: 'Mesa com notebook e papéis organizados' },
      { titulo: 'Imposto de Renda', texto: 'Declaração de pessoa física feita com atenção a cada dedução.', foto: '../img/cine/contador/atendimento-p.webp', alt: 'Contadora conferindo documentos' }
    ],
    passosTitulo: 'Trocar de contador é simples',
    passos: [
      { titulo: 'Conversa', texto: 'Entendemos o seu negócio e o que você precisa.' },
      { titulo: 'Proposta', texto: 'Você recebe o valor mensal por escrito.' },
      { titulo: 'Transição', texto: 'Nós falamos com o contador antigo e pegamos tudo.' },
      { titulo: 'Rotina', texto: 'Guias, relatórios e dúvidas pelo WhatsApp.' }
    ],
    galeriaRotulo: 'O escritório',
    galeriaTitulo: 'Organização que dá para ver',
    galeria: [
      { foto: '../img/cine/contador/escritorio-p.webp', alt: 'Escritório claro com plantas', legenda: 'Escritório' },
      { foto: '../img/cine/contador/abertura-3-p.webp', alt: 'Contadora analisando documentos', legenda: 'Análise' },
      { foto: '../img/cine/contador/imposto-p.webp', alt: 'Relatório com números', legenda: 'Relatórios' },
      { foto: '../img/cine/contador/abertura-1-p.webp', alt: 'Mesa de trabalho iluminada', legenda: 'Atendimento' }
    ],
    depoimento: {
      selo: 'Depoimento de exemplo',
      texto: 'Antes eu vivia com medo de multa. Hoje recebo as guias no WhatsApp e sei exatamente quanto vou pagar.',
      autor: 'Cliente de exemplo',
      detalhe: 'Empresa do Simples Nacional',
      nota: 'Texto ilustrativo. No seu site entram avaliações reais dos seus clientes.'
    },
    perguntas: [
      { p: 'Atendem MEI?', r: 'Sim, e também ajudamos na passagem de MEI para microempresa quando chega a hora.' },
      { p: 'Como é feita a troca de contador?', r: 'Nós cuidamos de tudo: pedimos os documentos ao escritório anterior e organizamos a transição.' },
      { p: 'Preciso ir ao escritório?', r: 'Não. Todo o atendimento pode ser feito pelo WhatsApp e por e-mail.' },
      { p: 'Atendem empresas fora de {cidade}?', r: 'Sim. Como o trabalho é digital, atendemos empresas de todo o estado.' }
    ],
    horarios: [['Segunda a sexta', '8h às 17h30'], ['Atendimento', 'WhatsApp e e-mail'], ['Reuniões', 'com hora marcada']],
    contato: {
      titulo: 'Vamos organizar a sua empresa?',
      texto: 'Conte um pouco sobre o seu negócio e receba uma proposta sem compromisso.',
      botao: 'Chamar no WhatsApp'
    }
  }
};

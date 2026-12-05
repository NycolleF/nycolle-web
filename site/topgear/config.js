window.SITE = {
  nome: "TopGear Centro Automotivo",

  whatsapp: {
    numero: "5553991344946", // só dígitos, com DDI 55 + DDD 53
    mensagem: "Olá, vim pelo site e gostaria de agendar",
  },

  contato: {
    // Sem e-mail: o formulário abre o WhatsApp com a mensagem pronta.
    // Se um dia o cliente quiser receber por e-mail, preencha o endereço e troque modo para "email".
    modo: "whatsapp",
    email: "",
    web3formsChave: "",
    assunto: "Novo contato pelo site TopGear Centro Automotivo",
  },

  frames: {
    total: 160,
    totalMobile: 80, // menos quadros no celular, para não travar
    desktop: "topgear/assets/frames/desktop/f_{n}.webp",
    mobile: "topgear/assets/frames/celular/f_{n}.webp",
  },
};

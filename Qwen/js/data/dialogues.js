// ============================================
// Diálogos e Lore por Andar
// ============================================

var DIALOGUES = {
  // Andar 1
  floor1_entry: [
    { speaker: '?', portrait: '😵', text: 'Onde... onde estou? Minha cabeça está tonta...' },
    { speaker: '?', portrait: '😵', text: 'Não consigo me lembrar de nada. Este lugar é úmido e escuro...' },
    { speaker: 'Sistema', portrait: '📜', text: 'Você está no Andar 1: Masmorra Úmida. Encontre a escada para subir!' }
  ],
  floor1_npc: [
    { speaker: 'Rato Falante', portrait: '🐀', text: 'Ssssk... cuidado com o Slime Rei lá em cima! Ele não deixa ninguém passar!' },
    { speaker: 'Rato Falante', portrait: '🐀', text: 'Se encontrar baús, abra! Às vezes tem coisas boas... ssssk!' }
  ],
  floor1_boss_defeat: [
    { speaker: 'Sistema', portrait: '📜', text: 'O Slime Rei foi derrotado! A Coroa do Slime brilha com poder antigo.' },
    { speaker: '?', portrait: '🤔', text: 'Uma memória retorna... Eu fui selado aqui por algum motivo...' }
  ],

  // Andar 2
  floor2_entry: [
    { speaker: 'Sistema', portrait: '📜', text: 'Andar 2: Catacumbas. Ossos e restos de aventureiros antigos.' },
    { speaker: '?', portrait: '🤔', text: 'Estes ossos... são de outros que tentaram escapar e falharam.' },
    { speaker: '?', portrait: '🤔', text: 'Preciso ficar forte. Algo me diz que tem mais pela frente...' }
  ],
  floor2_npc: [
    { speaker: 'Fantasma', portrait: '👻', text: 'Eu... morri aqui... tentando escapar... não cometa o mesmo erro...' },
    { speaker: 'Fantasma', portrait: '👻', text: 'O Cavaleiro Caído guarda a passagem. Derrote-o se puder...' }
  ],
  floor2_boss_defeat: [
    { speaker: 'Sistema', portrait: '📜', text: 'O Cavaleiro Caído foi vencido! A espada pulsa com energia.' },
    { speaker: '?', portrait: '💭', text: 'Mais memórias... Eu era um guardião... mas esqueci de quem guardava...' }
  ],

  // Andar 3
  floor3_entry: [
    { speaker: 'Sistema', portrait: '📜', text: 'Andar 3: Câmaras de Magma. O calor é intenso!' },
    { speaker: '?', portrait: '💭', text: 'O calor... me lembra algo. Fogo... poder... selamento...' },
    { speaker: '?', portrait: '💭', text: 'Estou mais perto de lembrar. O Dragão Filhote guarda o segredo!' }
  ],
  floor3_npc: [
    { speaker: 'Salamandra', portrait: '🦎', text: 'O magma aqui abaixo guarda o poder do selamento. Cuidado com o Dragão!' },
    { speaker: 'Salamandra', portrait: '🦎', text: 'Quem quer selar alguém precisa de muito poder... o que ele fez?' }
  ],
  floor3_boss_defeat: [
    { speaker: 'Sistema', portrait: '📜', text: 'O Dragão Filhote recuou! A Escama de Dragão queima na sua mão.' },
    { speaker: '?', portrait: '😲', text: 'Agora lembro! Eu fui o escolhido para selar O Selador!' },
    { speaker: '?', portrait: '😲', text: 'Mas ele traiu o ritual... e me prendeu aqui com ele!' }
  ],

  // Andar 4
  floor4_entry: [
    { speaker: 'Sistema', portrait: '📜', text: 'Andar 4: Santuário do Selador. O ar treme com magia.' },
    { speaker: 'Theron', portrait: '🗡️', text: 'Minha memória está completa! O Selador me traçou!' },
    { speaker: 'Theron', portrait: '🗡️', text: 'Vou terminar isso agora. Pelo todos que morreram aqui!' }
  ],
  floor4_npc: [
    { speaker: 'Wraith', portrait: '👤', text: 'O Selador... ele consumiu almas infinitas... cuidado, ele é forte demais...' },
    { speaker: 'Wraith', portrait: '👤', text: 'Sua luz interior é a única coisa que pode vencê-lo. Não desista.' }
  ],
  floor4_boss_defeat: [
    { speaker: 'Sistema', portrait: '📜', text: 'O Selador foi derrotado! O selamento se quebra!' },
    { speaker: 'Theron', portrait: '🌟', text: 'Liberdade! Consigo ver a luz do sol pela primeira vez...' },
    { speaker: 'Theron', portrait: '🌟', text: 'Lembrei de tudo. Meu nome... minha família... o mundo lá fora!' },
    { speaker: 'Sistema', portrait: '🎉', text: 'PARABÉNS! Você escapou da Dungeon e recuperou sua memória!' }
  ]
};

// Mensagens de evento
var EVENT_MESSAGES = {
  chest_opened: 'Você abriu um baú!',
  chest_locked: 'O baú está trancado. Você precisa de uma chave!',
  chest_trapped: 'Armadilha! Você levou dano!',
  stair_unlocked: 'A escada para o próximo andar está desbloqueada!',
  stair_locked: 'A escada está selada. Derrote o chefão primeiro!',
  sanctuary: 'Você encontrou um santuário! HP e MP restaurados. Save automático.',
  low_hp: 'Seu HP está crítico!',
  poisoned: 'Você está envenenado!',
  level_up: 'LEVEL UP! Você alcançou o nível {level}!'
};

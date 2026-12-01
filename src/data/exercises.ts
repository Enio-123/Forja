import type { Exercise } from '../lib/types';

type E = Omit<Exercise, 'premium'> & { premium?: boolean };
const ALL: Place3 = ['casa', 'academia', 'ar_livre'];
type Place3 = Exercise['places'];
const GYM: Place3 = ['academia'];
const HOME_GYM: Place3 = ['casa', 'academia'];

const list: E[] = [
  // ---------- Pernas ----------
  {
    id: 'agachamento-livre', name: 'Agachamento livre', category: 'forca', pattern: 'agachar',
    muscles: ['quadriceps', 'gluteos', 'core'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'reps', stress: ['joelho'], anim: 'agachar',
    description: 'Movimento base de pernas. Fortalece coxas e glúteos e melhora a estabilidade do quadril.',
    steps: ['Pés na largura dos ombros, pontas levemente para fora.', 'Leve o quadril para trás e para baixo, peito aberto.', 'Desça até onde mantiver a coluna neutra e os calcanhares no chão.', 'Empurre o chão e volte estendendo quadril e joelhos.'],
    tip: 'Joelhos acompanham a direção das pontas dos pés.'
  },
  {
    id: 'agachamento-caixa', name: 'Agachamento no banco', category: 'forca', pattern: 'agachar',
    muscles: ['quadriceps', 'gluteos'], equipment: ['banco'], places: HOME_GYM, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'agachar',
    description: 'Versão guiada do agachamento: o banco limita a profundidade e dá segurança.',
    steps: ['Fique de costas para um banco ou cadeira firme.', 'Sente devagar, apenas encostando o glúteo.', 'Sem relaxar, levante empurrando o chão.'],
    tip: 'Boa opção para quem sente desconforto no joelho em agachamentos profundos.'
  },
  {
    id: 'agachamento-goblet', name: 'Agachamento goblet', category: 'forca', pattern: 'agachar',
    muscles: ['quadriceps', 'gluteos', 'core'], equipment: ['halteres'], places: HOME_GYM, level: 'iniciante',
    mode: 'reps', stress: ['joelho'], anim: 'agachar',
    description: 'Agachamento segurando um halter junto ao peito, o que ajuda a manter o tronco ereto.',
    steps: ['Segure um halter na vertical junto ao peito.', 'Desça mantendo os cotovelos entre os joelhos.', 'Suba sem deixar o peito cair para frente.'],
    tip: 'Mantenha o halter colado ao corpo durante todo o movimento.'
  },
  {
    id: 'agachamento-barra', name: 'Agachamento com barra', category: 'forca', pattern: 'agachar',
    muscles: ['quadriceps', 'gluteos', 'core'], equipment: ['barra'], places: GYM, level: 'intermediario',
    mode: 'reps', stress: ['joelho', 'lombar'], anim: 'agachar', premium: true,
    description: 'Principal exercício de força para membros inferiores, com carga nas costas.',
    steps: ['Barra apoiada no trapézio, mãos firmes.', 'Respire fundo e trave o abdômen.', 'Desça controlando até a profundidade segura.', 'Suba mantendo a barra sobre o meio do pé.'],
    tip: 'Use os pinos de segurança do rack.'
  },
  {
    id: 'leg-press', name: 'Leg press', category: 'forca', pattern: 'agachar',
    muscles: ['quadriceps', 'gluteos'], equipment: ['maquinas'], places: GYM, level: 'iniciante',
    mode: 'reps', stress: ['joelho'], anim: 'agachar',
    description: 'Empurrada de pernas na máquina, com o tronco apoiado.',
    steps: ['Costas e quadril apoiados no encosto.', 'Pés no meio da plataforma, na largura do quadril.', 'Desça até cerca de 90 graus nos joelhos.', 'Empurre sem travar os joelhos no final.'],
    tip: 'Não deixe o quadril sair do banco na descida.'
  },
  {
    id: 'avanco', name: 'Avanço alternado', category: 'forca', pattern: 'avancar',
    muscles: ['quadriceps', 'gluteos'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'reps', stress: ['joelho'], anim: 'avancar',
    description: 'Passada à frente que trabalha uma perna por vez e o equilíbrio.',
    steps: ['Em pé, dê um passo largo à frente.', 'Desça até os dois joelhos formarem cerca de 90 graus.', 'Empurre com a perna da frente e volte.', 'Alterne as pernas.'],
    tip: 'O tronco fica ereto e o joelho da frente não passa muito da ponta do pé.'
  },
  {
    id: 'afundo-bulgaro', name: 'Agachamento búlgaro', category: 'forca', pattern: 'avancar',
    muscles: ['quadriceps', 'gluteos'], equipment: ['banco'], places: HOME_GYM, level: 'intermediario',
    mode: 'reps', stress: ['joelho'], anim: 'avancar', premium: true,
    description: 'Agachamento unilateral com o pé de trás apoiado em um banco.',
    steps: ['Apoie o peito do pé de trás no banco.', 'Desça na vertical com a perna da frente.', 'Suba empurrando com o calcanhar da frente.'],
    tip: 'Faça todas as repetições de um lado e depois troque.'
  },
  {
    id: 'ponte-gluteo', name: 'Ponte de glúteo', category: 'forca', pattern: 'dobradica',
    muscles: ['gluteos', 'posterior', 'core'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'ponte',
    description: 'Elevação do quadril deitado, com baixo impacto nas articulações.',
    steps: ['Deitado de costas, joelhos dobrados e pés no chão.', 'Contraia o glúteo e eleve o quadril.', 'Segure um segundo no alto e desça devagar.'],
    tip: 'Suba até alinhar ombros, quadril e joelhos, sem arquear a lombar.'
  },
  {
    id: 'stiff-halteres', name: 'Stiff com halteres', category: 'forca', pattern: 'dobradica',
    muscles: ['posterior', 'gluteos'], equipment: ['halteres'], places: HOME_GYM, level: 'iniciante',
    mode: 'reps', stress: ['lombar'], anim: 'dobradica',
    description: 'Dobradiça de quadril que fortalece a parte de trás das coxas.',
    steps: ['Halteres à frente das coxas, joelhos levemente flexionados.', 'Leve o quadril para trás deslizando os pesos rente às pernas.', 'Desça até sentir alongar o posterior, coluna neutra.', 'Volte contraindo os glúteos.'],
    tip: 'O movimento vem do quadril, não da coluna.'
  },
  {
    id: 'kettlebell-swing', name: 'Swing com kettlebell', category: 'cardio', pattern: 'dobradica',
    muscles: ['gluteos', 'posterior', 'core'], equipment: ['kettlebell'], places: HOME_GYM, level: 'intermediario',
    mode: 'reps', stress: ['lombar'], anim: 'dobradica', premium: true,
    description: 'Balanço explosivo do kettlebell com impulso do quadril.',
    steps: ['Kettlebell entre as pernas, quadril para trás.', 'Projete o quadril à frente com força.', 'Deixe o peso subir até a altura do peito.', 'Acompanhe a descida voltando à dobradiça.'],
    tip: 'Os braços só guiam, quem levanta o peso é o quadril.'
  },
  {
    id: 'levantamento-terra', name: 'Levantamento terra', category: 'forca', pattern: 'dobradica',
    muscles: ['posterior', 'gluteos', 'costas', 'core'], equipment: ['barra'], places: GYM, level: 'avancado',
    mode: 'reps', stress: ['lombar'], anim: 'dobradica', premium: true,
    description: 'Levantar a barra do chão até ficar em pé. Exige técnica e progressão cuidadosa.',
    steps: ['Barra sobre o meio do pé, pegada na largura dos ombros.', 'Quadril para trás, coluna neutra, peito aberto.', 'Empurre o chão e estenda quadril e joelhos juntos.', 'Desça a barra pelo mesmo caminho.'],
    tip: 'Se a coluna arredondar, reduza a carga.'
  },
  {
    id: 'mesa-flexora', name: 'Mesa flexora', category: 'forca', pattern: 'dobradica',
    muscles: ['posterior'], equipment: ['maquinas'], places: GYM, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'dobradica',
    description: 'Flexão de joelhos na máquina, isolando o posterior da coxa.',
    steps: ['Deite com o rolo logo acima dos calcanhares.', 'Flexione os joelhos trazendo o rolo em direção ao glúteo.', 'Volte devagar sem deixar o peso bater.'],
    tip: 'Mantenha o quadril encostado no banco.'
  },
  {
    id: 'panturrilha', name: 'Elevação de panturrilha', category: 'forca', pattern: 'agachar',
    muscles: ['panturrilha'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'panturrilha',
    description: 'Subida na ponta dos pés para fortalecer as panturrilhas.',
    steps: ['Em pé, apoie a mão em uma parede se precisar.', 'Suba na ponta dos pés o mais alto possível.', 'Desça devagar até o calcanhar quase tocar o chão.'],
    tip: 'Faça a descida em dois a três segundos.'
  },

  // ---------- Empurrar ----------
  {
    id: 'flexao-inclinada', name: 'Flexão inclinada', category: 'forca', pattern: 'empurrar_h',
    muscles: ['peito', 'triceps', 'ombros'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'reps', stress: ['punho'], anim: 'flexao',
    description: 'Flexão com as mãos apoiadas em uma superfície elevada. Mais fácil que a do chão.',
    steps: ['Mãos em um banco, mesa ou parede, na largura dos ombros.', 'Corpo reto da cabeça aos calcanhares.', 'Desça o peito até perto do apoio.', 'Empurre e volte.'],
    tip: 'Quanto mais alto o apoio, mais fácil fica.'
  },
  {
    id: 'flexao', name: 'Flexão de braço', category: 'forca', pattern: 'empurrar_h',
    muscles: ['peito', 'triceps', 'ombros', 'core'], equipment: ['nenhum'], places: ALL, level: 'intermediario',
    mode: 'reps', stress: ['punho', 'ombro'], anim: 'flexao',
    description: 'Empurrada clássica com o peso do corpo.',
    steps: ['Mãos um pouco além da largura dos ombros.', 'Abdômen e glúteos contraídos, corpo em linha.', 'Desça até o peito ficar perto do chão.', 'Empurre o chão e volte.'],
    tip: 'Cotovelos a cerca de 45 graus do tronco.'
  },
  {
    id: 'supino-halteres', name: 'Supino com halteres', category: 'forca', pattern: 'empurrar_h',
    muscles: ['peito', 'triceps', 'ombros'], equipment: ['halteres', 'banco'], places: HOME_GYM, level: 'iniciante',
    mode: 'reps', stress: ['ombro'], anim: 'supino',
    description: 'Empurrada deitado com halteres, com amplitude livre para cada braço.',
    steps: ['Deitado no banco, halteres na altura do peito.', 'Pés firmes no chão, escápulas apertadas.', 'Empurre os halteres para cima.', 'Desça controlando.'],
    tip: 'Não deixe os halteres baterem no alto.'
  },
  {
    id: 'supino-barra', name: 'Supino com barra', category: 'forca', pattern: 'empurrar_h',
    muscles: ['peito', 'triceps', 'ombros'], equipment: ['barra', 'banco'], places: GYM, level: 'intermediario',
    mode: 'reps', stress: ['ombro'], anim: 'supino', premium: true,
    description: 'Empurrada deitado com barra, o exercício de força clássico para o peito.',
    steps: ['Olhos abaixo da barra, pegada um pouco além dos ombros.', 'Desça a barra até a linha do peito.', 'Empurre de volta mantendo os pés firmes.'],
    tip: 'Treine com alguém dando segurança quando a carga for alta.'
  },
  {
    id: 'desenvolvimento-halteres', name: 'Desenvolvimento com halteres', category: 'forca', pattern: 'empurrar_v',
    muscles: ['ombros', 'triceps'], equipment: ['halteres'], places: HOME_GYM, level: 'iniciante',
    mode: 'reps', stress: ['ombro'], anim: 'desenvolvimento',
    description: 'Empurrada acima da cabeça para ombros e tríceps.',
    steps: ['Halteres na altura dos ombros, palmas para frente.', 'Abdômen firme, sem arquear a lombar.', 'Empurre até quase estender os braços.', 'Desça até a altura das orelhas.'],
    tip: 'Pode ser feito sentado para mais estabilidade.'
  },
  {
    id: 'desenvolvimento-elastico', name: 'Desenvolvimento com elástico', category: 'forca', pattern: 'empurrar_v',
    muscles: ['ombros', 'triceps'], equipment: ['elastico'], places: ALL, level: 'iniciante',
    mode: 'reps', stress: ['ombro'], anim: 'desenvolvimento',
    description: 'Empurrada acima da cabeça com resistência do elástico.',
    steps: ['Pise no meio do elástico.', 'Segure as pontas na altura dos ombros.', 'Empurre para cima e volte devagar.'],
    tip: 'Ajuste a tensão pisando com os pés mais afastados.'
  },
  {
    id: 'mergulho-banco', name: 'Mergulho no banco', category: 'forca', pattern: 'braco',
    muscles: ['triceps', 'ombros'], equipment: ['banco'], places: HOME_GYM, level: 'iniciante',
    mode: 'reps', stress: ['ombro', 'punho'], anim: 'mergulho',
    description: 'Flexão de cotovelos com as mãos apoiadas atrás do corpo.',
    steps: ['Mãos na borda do banco, dedos para frente.', 'Pernas à frente, joelhos dobrados.', 'Desça dobrando os cotovelos até cerca de 90 graus.', 'Empurre e volte.'],
    tip: 'Mantenha o quadril perto do banco.'
  },
  {
    id: 'triceps-polia', name: 'Tríceps na polia', category: 'forca', pattern: 'braco',
    muscles: ['triceps'], equipment: ['maquinas'], places: GYM, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'rosca',
    description: 'Extensão de cotovelos na polia alta.',
    steps: ['Cotovelos colados ao corpo.', 'Empurre a barra ou corda para baixo até estender os braços.', 'Volte devagar até a altura do peito.'],
    tip: 'Só o antebraço se move.'
  },

  // ---------- Puxar ----------
  {
    id: 'remada-halter', name: 'Remada unilateral com halter', category: 'forca', pattern: 'puxar_h',
    muscles: ['costas', 'biceps'], equipment: ['halteres'], places: HOME_GYM, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'remada',
    description: 'Puxada de um braço por vez, com apoio para proteger a lombar.',
    steps: ['Apoie mão e joelho em um banco, coluna reta.', 'Puxe o halter em direção ao quadril.', 'Desça estendendo o braço sem girar o tronco.'],
    tip: 'Pense em levar o cotovelo para trás, não a mão para cima.'
  },
  {
    id: 'remada-elastico', name: 'Remada com elástico', category: 'forca', pattern: 'puxar_h',
    muscles: ['costas', 'biceps'], equipment: ['elastico'], places: ALL, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'remada',
    description: 'Puxada horizontal com elástico preso à frente.',
    steps: ['Prenda o elástico em algo firme na altura do peito.', 'Puxe trazendo os cotovelos para trás.', 'Aperte as escápulas e volte devagar.'],
    tip: 'Ombros longe das orelhas.'
  },
  {
    id: 'remada-australiana', name: 'Remada invertida', category: 'forca', pattern: 'puxar_h',
    muscles: ['costas', 'biceps', 'core'], equipment: ['barra_fixa'], places: ['academia', 'ar_livre'], level: 'intermediario',
    mode: 'reps', stress: [], anim: 'remada',
    description: 'Puxada com o peso do corpo pendurado em uma barra baixa.',
    steps: ['Segure uma barra na altura do quadril e deite por baixo.', 'Corpo reto, calcanhares no chão.', 'Puxe o peito até a barra.', 'Desça controlando.'],
    tip: 'Quanto mais em pé o corpo, mais fácil.'
  },
  {
    id: 'puxada-frente', name: 'Puxada na frente', category: 'forca', pattern: 'puxar_v',
    muscles: ['costas', 'biceps'], equipment: ['maquinas'], places: GYM, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'puxada',
    description: 'Puxada vertical na máquina, preparação para a barra fixa.',
    steps: ['Pegada um pouco além dos ombros.', 'Puxe a barra até a altura do queixo.', 'Volte estendendo os braços devagar.'],
    tip: 'Peito aberto e sem balançar o tronco.'
  },
  {
    id: 'barra-fixa', name: 'Barra fixa', category: 'forca', pattern: 'puxar_v',
    muscles: ['costas', 'biceps', 'core'], equipment: ['barra_fixa'], places: ['casa', 'academia', 'ar_livre'], level: 'avancado',
    mode: 'reps', stress: ['ombro'], anim: 'puxada', premium: true,
    description: 'Subir o corpo pendurado até o queixo passar da barra.',
    steps: ['Pendure-se com pegada pronada.', 'Puxe levando o peito em direção à barra.', 'Desça até estender os braços por completo.'],
    tip: 'Se ainda não consegue, faça só a descida lenta.'
  },
  {
    id: 'rosca-halteres', name: 'Rosca com halteres', category: 'forca', pattern: 'braco',
    muscles: ['biceps'], equipment: ['halteres'], places: HOME_GYM, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'rosca',
    description: 'Flexão de cotovelos para fortalecer os bíceps.',
    steps: ['Halteres ao lado do corpo, palmas para frente.', 'Suba dobrando os cotovelos sem mover os ombros.', 'Desça devagar.'],
    tip: 'Cotovelos fixos ao lado do tronco.'
  },
  {
    id: 'rosca-elastico', name: 'Rosca com elástico', category: 'forca', pattern: 'braco',
    muscles: ['biceps'], equipment: ['elastico'], places: ALL, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'rosca',
    description: 'Rosca bíceps usando a tensão do elástico.',
    steps: ['Pise no elástico e segure as pontas.', 'Dobre os cotovelos subindo as mãos.', 'Volte controlando.'],
    tip: 'Mantenha o tronco parado.'
  },

  // ---------- Core ----------
  {
    id: 'prancha', name: 'Prancha', category: 'core', pattern: 'core',
    muscles: ['core', 'ombros'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'tempo', stress: ['ombro'], anim: 'prancha',
    description: 'Sustentação isométrica que fortalece todo o centro do corpo.',
    steps: ['Antebraços no chão, cotovelos abaixo dos ombros.', 'Corpo reto da cabeça aos calcanhares.', 'Contraia abdômen e glúteos e respire normalmente.'],
    tip: 'Se a lombar afundar, apoie os joelhos.'
  },
  {
    id: 'prancha-lateral', name: 'Prancha lateral', category: 'core', pattern: 'core',
    muscles: ['core'], equipment: ['nenhum'], places: ALL, level: 'intermediario',
    mode: 'tempo', stress: ['ombro'], anim: 'prancha',
    description: 'Sustentação de lado, focada nos músculos laterais do tronco.',
    steps: ['Deite de lado e apoie o antebraço no chão.', 'Eleve o quadril alinhando o corpo.', 'Segure e depois troque de lado.'],
    tip: 'Versão mais fácil: joelhos dobrados no chão.'
  },
  {
    id: 'dead-bug', name: 'Dead bug', category: 'core', pattern: 'core',
    muscles: ['core'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'deadbug',
    description: 'Exercício de controle do abdômen com a lombar protegida no chão.',
    steps: ['Deitado, braços para cima e joelhos a 90 graus.', 'Estenda o braço e a perna opostos devagar.', 'Volte e alterne os lados.'],
    tip: 'A lombar não sai do chão em nenhum momento.'
  },
  {
    id: 'bird-dog', name: 'Perdigueiro', category: 'core', pattern: 'core',
    muscles: ['core', 'gluteos', 'costas'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'reps', stress: ['punho'], anim: 'perdigueiro',
    description: 'Estabilidade de tronco em quatro apoios, gentil com a lombar.',
    steps: ['Mãos abaixo dos ombros e joelhos abaixo do quadril.', 'Estenda o braço e a perna opostos.', 'Segure um segundo e volte. Alterne.'],
    tip: 'Imagine um copo de água nas costas.'
  },
  {
    id: 'abdominal-crunch', name: 'Abdominal curto', category: 'core', pattern: 'core',
    muscles: ['core'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'reps', stress: [], anim: 'abdominal',
    description: 'Flexão curta do tronco para o abdômen.',
    steps: ['Deitado, joelhos dobrados e pés no chão.', 'Mãos ao lado da cabeça sem puxar o pescoço.', 'Tire as escápulas do chão e volte.'],
    tip: 'Solte o ar na subida.'
  },
  {
    id: 'elevacao-pernas', name: 'Elevação de pernas', category: 'core', pattern: 'core',
    muscles: ['core'], equipment: ['nenhum'], places: ALL, level: 'intermediario',
    mode: 'reps', stress: ['lombar'], anim: 'abdominal', premium: true,
    description: 'Elevar as pernas estendidas deitado, foco na parte baixa do abdômen.',
    steps: ['Deitado, mãos ao lado do corpo.', 'Suba as pernas juntas até 90 graus.', 'Desça devagar sem deixar a lombar arquear.'],
    tip: 'Dobre os joelhos para facilitar.'
  },

  // ---------- Cardio ----------
  {
    id: 'polichinelo', name: 'Polichinelo', category: 'cardio', pattern: 'cardio',
    muscles: ['corpo_todo'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'tempo', stress: ['impacto', 'joelho'], anim: 'polichinelo',
    description: 'Saltos abrindo e fechando pernas e braços para elevar a frequência cardíaca.',
    steps: ['Pés juntos e braços ao lado do corpo.', 'Salte abrindo as pernas e subindo os braços.', 'Salte de volta à posição inicial.'],
    tip: 'Sem impacto: abra uma perna de cada vez.'
  },
  {
    id: 'polichinelo-sem-salto', name: 'Polichinelo sem salto', category: 'cardio', pattern: 'cardio',
    muscles: ['corpo_todo'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'tempo', stress: [], anim: 'polichinelo',
    description: 'Versão de baixo impacto: um pé de cada vez para o lado, braços sobem juntos.',
    steps: ['Dê um passo lateral subindo os braços.', 'Volte e troque de lado.', 'Mantenha um ritmo contínuo.'],
    tip: 'Acelere o ritmo para aumentar a intensidade.'
  },
  {
    id: 'marcha-joelhos', name: 'Marcha com joelho alto', category: 'cardio', pattern: 'cardio',
    muscles: ['corpo_todo', 'core'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'tempo', stress: [], anim: 'corrida',
    description: 'Marcha no lugar subindo os joelhos, sem impacto.',
    steps: ['Em pé, suba um joelho até a altura do quadril.', 'Alterne as pernas no ritmo.', 'Braços acompanham o movimento.'],
    tip: 'Para mais intensidade, transforme em corrida no lugar.'
  },
  {
    id: 'corrida-lugar', name: 'Corrida no lugar', category: 'cardio', pattern: 'cardio',
    muscles: ['corpo_todo'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'tempo', stress: ['impacto'], anim: 'corrida',
    description: 'Corrida estacionária com joelhos elevados.',
    steps: ['Corra no lugar apoiando a ponta dos pés.', 'Suba os joelhos e mova os braços.', 'Mantenha a respiração contínua.'],
    tip: 'Aterrisse leve.'
  },
  {
    id: 'escalador', name: 'Escalador', category: 'cardio', pattern: 'cardio',
    muscles: ['core', 'ombros', 'corpo_todo'], equipment: ['nenhum'], places: ALL, level: 'intermediario',
    mode: 'tempo', stress: ['punho', 'ombro'], anim: 'escalador',
    description: 'Em posição de prancha alta, traga os joelhos ao peito alternadamente.',
    steps: ['Mãos abaixo dos ombros, corpo reto.', 'Leve um joelho em direção ao peito.', 'Troque as pernas em ritmo constante.'],
    tip: 'O quadril não sobe.'
  },
  {
    id: 'burpee', name: 'Burpee', category: 'cardio', pattern: 'cardio',
    muscles: ['corpo_todo'], equipment: ['nenhum'], places: ALL, level: 'avancado',
    mode: 'tempo', stress: ['impacto', 'joelho', 'punho', 'lombar'], anim: 'burpee', premium: true,
    description: 'Agachar, ir à prancha, voltar e saltar. Muito intenso.',
    steps: ['Agache e apoie as mãos no chão.', 'Jogue os pés para trás até a prancha.', 'Volte os pés para perto das mãos.', 'Fique em pé e salte.'],
    tip: 'Tire o salto e a flexão para uma versão mais leve.'
  },
  {
    id: 'corda-naval', name: 'Corda naval', category: 'cardio', pattern: 'cardio',
    muscles: ['ombros', 'core', 'corpo_todo'], equipment: ['corda'], places: GYM, level: 'intermediario',
    mode: 'tempo', stress: ['ombro'], anim: 'corda', premium: true,
    description: 'Ondas alternadas com cordas pesadas.',
    steps: ['Semiagachado, uma ponta da corda em cada mão.', 'Alterne os braços criando ondas rápidas.', 'Mantenha o tronco firme.'],
    tip: 'O movimento vem dos ombros, com joelhos levemente dobrados.'
  },
  {
    id: 'pular-corda', name: 'Pular corda', category: 'cardio', pattern: 'cardio',
    muscles: ['panturrilha', 'corpo_todo'], equipment: ['corda'], places: ALL, level: 'iniciante',
    mode: 'tempo', stress: ['impacto', 'joelho'], anim: 'polichinelo',
    description: 'Saltos curtos com a corda, ótimo para condicionamento.',
    steps: ['Cotovelos perto do corpo, giro pelos punhos.', 'Saltos baixos na ponta dos pés.', 'Ritmo constante.'],
    tip: 'Comece com blocos curtos.'
  },
  {
    id: 'agachamento-salto', name: 'Agachamento com salto', category: 'cardio', pattern: 'agachar',
    muscles: ['quadriceps', 'gluteos'], equipment: ['nenhum'], places: ALL, level: 'intermediario',
    mode: 'reps', stress: ['impacto', 'joelho'], anim: 'agachar', premium: true,
    description: 'Agachamento seguido de salto vertical.',
    steps: ['Agache como no livre.', 'Suba explodindo e salte.', 'Aterrisse macio já descendo para a próxima.'],
    tip: 'Aterrisse com os joelhos alinhados aos pés.'
  },

  // ---------- Mobilidade ----------
  {
    id: 'gato-camelo', name: 'Gato e camelo', category: 'mobilidade', pattern: 'mobilidade',
    muscles: ['costas', 'core'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'tempo', stress: ['punho'], anim: 'gato',
    description: 'Mobilidade da coluna em quatro apoios, alternando curvar e estender.',
    steps: ['Mãos abaixo dos ombros, joelhos abaixo do quadril.', 'Arredonde as costas olhando para o umbigo.', 'Depois estenda olhando à frente. Alterne devagar.'],
    tip: 'Acompanhe com a respiração.'
  },
  {
    id: 'mobilidade-quadril', name: 'Alongamento do quadril ajoelhado', category: 'mobilidade', pattern: 'mobilidade',
    muscles: ['gluteos', 'quadriceps'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'tempo', stress: ['joelho'], anim: 'mobilidade',
    description: 'Ajoelhado em posição de avanço, leve o quadril à frente para alongar a frente da coxa e do quadril.',
    steps: ['Apoie um joelho no chão e o outro pé à frente.', 'Contraia o glúteo da perna de trás.', 'Leve o quadril à frente devagar, tronco alto. Troque de lado na metade.'],
    tip: 'Use uma toalha dobrada sob o joelho.'
  },
  {
    id: 'alongamento-peito', name: 'Abertura torácica', category: 'mobilidade', pattern: 'mobilidade',
    muscles: ['peito', 'costas'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'tempo', stress: [], anim: 'mobilidade',
    description: 'Deitado de lado, abra o braço de cima girando o tronco.',
    steps: ['Deite de lado, joelhos dobrados, braços à frente.', 'Abra o braço de cima até o outro lado.', 'Volte devagar e repita. Troque de lado na metade.'],
    tip: 'Os joelhos ficam juntos no chão.'
  },
  {
    id: 'alongamento-posterior', name: 'Alongamento de posterior', category: 'mobilidade', pattern: 'mobilidade',
    muscles: ['posterior'], equipment: ['nenhum'], places: ALL, level: 'iniciante',
    mode: 'tempo', stress: [], anim: 'mobilidade',
    description: 'Alongamento suave da parte de trás das coxas.',
    steps: ['Em pé, apoie um calcanhar à frente.', 'Incline o tronco com a coluna reta até sentir alongar.', 'Segure respirando e troque de perna.'],
    tip: 'Alongar não deve doer.'
  }
];

export const EXERCISES: Exercise[] = list.map((e) => ({ premium: false, ...e }));
export const EXERCISE_MAP = new Map(EXERCISES.map((e) => [e.id, e]));
export const getExercise = (id: string) => EXERCISE_MAP.get(id);

/* ==========================================================================
   Projeto Demonstrativo Isolado e Guia Didático do C4 Model
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.Demo = (function() {
  function getDemoTeamDescriptor() {
    return {
      id: "DEMO",
      name: "Sistema de Gerenciamento Acadêmico",
      teamLabel: "Equipe Exemplo",
      po: "Ana Paula Silva",
      integrantes: ["Ana Paula Silva (PO)", "Lucas Ferreira (Back-end)", "Mariana Costa (Front-end)"],
      description: "Sistema acadêmico para consulta de notas, acompanhamento de atividades e avisos por e-mail.",
      problem: "Dificuldade dos estudantes em acompanhar notas, faltas e entregas de atividades em um único ambiente.",
      objective: "Centralizar informações acadêmicas entre estudantes, docentes e secretaria.",
      targetAudience: "Estudantes e docentes universitários.",
      isDemo: true
    };
  }

  function createDemoModel(turmaCfg) {
    const team = getDemoTeamDescriptor();
    const m = window.C4B.Model.createEmptyModel(turmaCfg, team);
    m.meta.isDemo = true;

    m.architecture.primaryStyles = ["Cliente-servidor", "Arquitetura em camadas"];
    m.architecture.complementaryPatterns = ["MVC (Model-View-Controller)", "RESTful API", "Repository"];
    m.architecture.justification = "A separação entre aplicação web em React e API em Node.js com banco PostgreSQL permite desenvolvimento paralelo entre front-end e back-end dentro do prazo do semestre.";
    m.architecture.alternativesConsidered = "Arquitetura de Microsserviços.";
    m.architecture.reasonsNotChosen = "Microsserviços adicionariam complexidade de mensageria e deploy desnecessária para o escopo inicial da disciplina.";
    m.architecture.expectedBenefits = "Manutenibilidade clara por camadas, facilidade de testes da API e evolução independente da interface.";
    m.architecture.limitations = "Escalabilidade inicial concentrada no servidor único da API e no banco relacional.";
    m.architecture.technologies = ["React", "Node.js", "Express", "PostgreSQL"];
    m.architecture.technicalConstraints = "Prazo de 1 semestre letivo e equipe de 3 integrantes.";
    m.architecture.nonFunctionalRequirements = "Autenticação segura, tempo de resposta inferior a 2s e interface responsiva.";
    m.architecture.adrs = [
      {
        id: "ADR001",
        title: "Adoção de PostgreSQL como banco de dados relacional",
        context: "Os dados acadêmicos (alunos, turmas, matrículas, notas) possuem relacionamentos fortes e exigem integridade transacional.",
        decision: "Utilizar PostgreSQL como SGBD principal.",
        justification: "Garante integridade referencial, consultas SQL confiáveis e ampla documentação.",
        consequences: "Necessidade de controle de migrações de schema.",
        status: "Aceita"
      }
    ];

    m.c4.persons = [
      { id: "PES001", name: "Estudante", role: "Usuário", description: "Consulta notas, faltas e atividades." },
      { id: "PES002", name: "Professor", role: "Docente", description: "Publica atividades e lança notas." }
    ];

    m.c4.externalSystems = [
      { id: "SIS001", name: "Serviço de E-mail", description: "Provedor SMTP externo", purpose: "Disparar avisos de novas notas e prazos" }
    ];

    m.c4.contextRelationships = [
      { id: "REL001", sourceId: "PES001", targetId: "SYS_MAIN", description: "Consulta notas e atividades" },
      { id: "REL002", sourceId: "PES002", targetId: "SYS_MAIN", description: "Lança notas e publica atividades" },
      { id: "REL003", sourceId: "SYS_MAIN", targetId: "SIS001", description: "Envia notificações por e-mail" }
    ];

    m.c4.containers = [
      { id: "CNT001", name: "Aplicação web", type: "Aplicação web", technology: "React", description: "SPA executada no navegador", responsibility: "Exibe menus, notas e atividades" },
      { id: "CNT004", name: "App mobile", type: "Aplicação mobile", technology: "React Native", description: "Aplicativo para Android e iOS", responsibility: "Consulta rápida de notas e avisos no celular" },
      { id: "CNT002", name: "API acadêmica", type: "API / Back-end", technology: "Node.js", description: "Serviço REST em Express", responsibility: "Executa regras acadêmicas" },
      { id: "CNT003", name: "Banco de dados", type: "Banco de dados", technology: "PostgreSQL", description: "Banco relacional", responsibility: "Armazena alunos, turmas e notas" }
    ];

    m.c4.containerRelationships = [
      { id: "REL004", sourceId: "PES001", targetId: "CNT001", description: "Acessa pelo navegador", protocol: "HTTPS" },
      { id: "REL014", sourceId: "PES001", targetId: "CNT004", description: "Acompanha notas no celular", protocol: "HTTPS" },
      { id: "REL005", sourceId: "PES002", targetId: "CNT001", description: "Gerencia turmas e notas", protocol: "HTTPS" },
      { id: "REL006", sourceId: "CNT001", targetId: "CNT002", description: "Solicita dados acadêmicos", protocol: "HTTPS / REST" },
      { id: "REL015", sourceId: "CNT004", targetId: "CNT002", description: "Consome API acadêmica", protocol: "JSON / HTTPS" },
      { id: "REL007", sourceId: "CNT002", targetId: "CNT003", description: "Consulta e grava registros", protocol: "SQL" },
      { id: "REL008", sourceId: "CNT002", targetId: "SIS001", description: "Dispara e-mails de aviso", protocol: "SMTP" }
    ];

    m.c4.components = [
      { id: "CMP001", containerId: "CNT002", name: "Controlador de Notas", type: "Controller", technology: "Express Router", description: "Endpoints REST de notas", responsibility: "Recebe requisições e valida entrada" },
      { id: "CMP002", containerId: "CNT002", name: "Serviço Acadêmico", type: "Service", technology: "Node.js", description: "Regras de cálculo e lançamento", responsibility: "Calcula médias e verifica permissões" },
      { id: "CMP003", containerId: "CNT002", name: "Repositório de Dados", type: "Repository", technology: "Prisma / SQL", description: "Camada de persistência", responsibility: "Executa consultas no PostgreSQL" }
    ];

    m.c4.componentRelationships = [
      { id: "REL009", containerId: "CNT002", sourceId: "CNT001", targetId: "CMP001", description: "Envia requisições de notas", protocol: "JSON / HTTPS" },
      { id: "REL010", containerId: "CNT002", sourceId: "CMP001", targetId: "CMP002", description: "Delega regras de negócio", protocol: "Chamada interna" },
      { id: "REL011", containerId: "CNT002", sourceId: "CMP002", targetId: "CMP003", description: "Solicita persistência", protocol: "Chamada interna" },
      { id: "REL012", containerId: "CNT002", sourceId: "CMP003", targetId: "CNT003", description: "Lê e escreve tabelas", protocol: "SQL" }
    ];

    m.c4.codeElements = [
      {
        id: "CLS001",
        componentId: "CMP002",
        kind: "class",
        name: "NotaService",
        stereotype: "service",
        responsibility: "Calcula média ponderada do estudante",
        attributes: [{ visibility: "-", name: "notaRepo", type: "INotaRepository" }],
        methods: [{ visibility: "+", name: "calcularMedia", params: "alunoId", returnType: "number" }]
      },
      {
        id: "CLS002",
        componentId: "CMP002",
        kind: "interface",
        name: "INotaRepository",
        stereotype: "interface",
        responsibility: "Contrato de acesso às notas",
        attributes: [],
        methods: [{ visibility: "+", name: "listarPorAluno", params: "alunoId", returnType: "Nota[]" }]
      }
    ];

    m.c4.codeRelationships = [
      { id: "REL013", componentId: "CMP002", sourceId: "CLS001", targetId: "CLS002", relationType: "dependency", description: "depende de", multiplicity: "" }
    ];

    window.C4B.Model.syncCounters(m);
    return m;
  }

  function openDidacticGuideModal() {
    const html =
      '<div class="guide-section">' +
        '<h4>1. Níveis do C4 Model</h4>' +
        '<p>Documentação progressiva em níveis (<a href="https://c4model.com/" target="_blank" rel="noopener noreferrer">c4model.com</a>). A plataforma contempla os níveis 1, 2 e 3.</p>' +
        '<table class="data-table guide-table">' +
          '<thead><tr><th>Nível</th><th>Escopo</th><th>Pergunta principal</th></tr></thead>' +
          '<tbody>' +
            '<tr><td><strong>1 · Contexto</strong></td><td>Sistema principal, pessoas e integrações externas.</td><td>Quem usa o sistema e com o que ele se comunica?</td></tr>' +
            '<tr><td><strong>2 · Contêineres</strong></td><td>Aplicações executáveis (web, mobile, API) e bancos. <em>(Não é Docker.)</em></td><td>Quais partes executáveis e armazenamentos existem?</td></tr>' +
            '<tr><td><strong>3 · Componentes</strong></td><td>Módulos internos de uma aplicação ou API.</td><td>Como um contêiner está dividido por dentro?</td></tr>' +
          '</tbody>' +
        '</table>' +
      '</div>' +

      '<div class="guide-section">' +
        '<h4>2. Roteiro das etapas na plataforma</h4>' +
        '<table class="data-table guide-table">' +
          '<thead><tr><th>Etapa</th><th>O que preencher</th><th>Regra</th></tr></thead>' +
          '<tbody>' +
            '<tr><td><strong>1. Identificação</strong></td><td>Nome do sistema, integrantes e <em>Descrição do sistema</em> (exibida no Nível 1).</td><td>Obrigatória</td></tr>' +
            '<tr><td><strong>2. Decisões arquiteturais</strong></td><td>Arquitetura adotada, tecnologias principais, justificativa e ADRs opcionais.</td><td>Obrigatória</td></tr>' +
            '<tr><td><strong>3. Contexto</strong></td><td>Pessoas (perfis de usuário), sistemas externos e setas ligando ao sistema principal.</td><td>Obrigatória</td></tr>' +
            '<tr><td><strong>4. Contêineres</strong></td><td>Front-end, API, banco e setas com <em>Protocolo</em> (ex.: HTTPS/REST, SQL).</td><td>Obrigatória</td></tr>' +
            '<tr><td><strong>5. Componentes</strong></td><td>Selecione uma aplicação/API do Nível 2 e cadastre seus módulos internos.</td><td>Mín. 1 no projeto</td></tr>' +
            '<tr><td><strong>6. Revisão</strong></td><td>Conferência automática de erros impeditivos e avisos de clareza.</td><td>Validação</td></tr>' +
            '<tr><td><strong>7. Exportação</strong></td><td>Download do documento em PDF e cópia de segurança em arquivo JSON.</td><td>Entrega</td></tr>' +
          '</tbody>' +
        '</table>' +
      '</div>' +

      '<div class="guide-section">' +
        '<h4>3. Conferência antes de entregar</h4>' +
        '<ul>' +
          '<li>Descreva a ação em todas as setas e informe o protocolo nas conexões do Nível 2.</li>' +
          '<li>Não misture bancos de dados no Nível 1 (Contexto) nem classes/tabelas no Nível 2.</li>' +
          '<li>Use <strong>Exportar JSON</strong> para salvar backup ou continuar o trabalho em outro navegador.</li>' +
        '</ul>' +
      '</div>';

    window.C4B.UI.openInfoModal("Guia — C4 Model Builder", html, true);
  }

  return {
    getDemoTeamDescriptor: getDemoTeamDescriptor,
    createDemoModel: createDemoModel,
    openDidacticGuideModal: openDidacticGuideModal
  };
})();

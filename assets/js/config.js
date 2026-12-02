/* ==========================================================================
   Configurações Globais, Catálogos C4 Model e Utilitários Seguros
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.Config = {
  SCHEMA_VERSION: "1.0.0",
  STORAGE_NAMESPACE: "c4builder_uepb_v1",

  // Convenção visual inspirada nos exemplos oficiais do C4 Model
  C4_COLORS: {
    person: {
      bg: "#08427B",
      border: "#052E56",
      text: "#FFFFFF"
    },
    system: {
      bg: "#1168BD",
      border: "#0B4884",
      text: "#FFFFFF"
    },
    external: {
      bg: "#8E98A2",
      border: "#646E78",
      text: "#FFFFFF"
    },
    container: {
      bg: "#438DD5",
      border: "#2E6295",
      text: "#FFFFFF"
    },
    web: {
      bg: "#438DD5",
      border: "#2E6295",
      text: "#FFFFFF"
    },
    mobile: {
      bg: "#438DD5",
      border: "#2E6295",
      text: "#FFFFFF"
    },
    desktop: {
      bg: "#438DD5",
      border: "#2E6295",
      text: "#FFFFFF"
    },
    service: {
      bg: "#438DD5",
      border: "#2E6295",
      text: "#FFFFFF"
    },
    storage: {
      bg: "#438DD5",
      border: "#2E6295",
      text: "#FFFFFF"
    },
    database: {
      bg: "#438DD5",
      border: "#2E6295",
      text: "#FFFFFF"
    },
    component: {
      bg: "#85BBF0",
      border: "#5B9BD5",
      text: "#0F172A"
    },
    boundary: {
      bg: "#F8FAFC",
      border: "#64748B",
      text: "#334155"
    },
    umlClass: {
      bg: "#FFFFFF",
      headerBg: "#EFF6FF",
      border: "#1E40AF",
      text: "#0F172A"
    },
    edge: {
      line: "#475569",
      text: "#1E293B"
    }
  },

  STEPS: [
    { id: "project", num: 1, title: "Identificação", required: true, diagramLevel: null },
    { id: "architecture", num: 2, title: "Decisões arquiteturais", required: true, diagramLevel: null },
    { id: "context", num: 3, title: "Contexto", required: true, diagramLevel: 1 },
    { id: "containers", num: 4, title: "Contêineres", required: true, diagramLevel: 2 },
    { id: "components", num: 5, title: "Componentes", required: true, diagramLevel: 3 },
    { id: "review", num: 6, title: "Revisão", required: true, diagramLevel: null },
    { id: "export", num: 7, title: "Exportação", required: true, diagramLevel: null }
  ],

  ARCHITECTURE_STYLES: [
    "Arquitetura monolítica",
    "Arquitetura em camadas",
    "Cliente-servidor",
    "Microsserviços",
    "Arquitetura orientada a eventos",
    "Arquitetura hexagonal",
    "Clean Architecture",
    "Arquitetura serverless",
    "Outra arquitetura"
  ],

  COMPLEMENTARY_PATTERNS: [
    "MVC (Model-View-Controller)",
    "MVVM",
    "MVP",
    "Repository",
    "Service Layer",
    "DTO (Data Transfer Object)",
    "API Gateway",
    "RESTful API",
    "GraphQL",
    "Observer / Pub-Sub",
    "CQRS",
    "Singleton / Factory"
  ],

  ADR_STATUSES: [
    "Proposta",
    "Aceita",
    "Em revisão",
    "Substituída",
    "Rejeitada"
  ],

  CONTAINER_TYPES: [
    "Aplicação web",
    "Aplicação mobile",
    "API / Back-end",
    "Banco de dados",
    "Armazenamento de arquivos",
    "Serviço / Worker",
    "Aplicação desktop",
    "Outro"
  ],

  TECH_SUGGESTIONS: [
    "React", "Next.js", "Angular", "Vue.js", "HTML/CSS/JS",
    "React Native", "Flutter", "Android (Kotlin)", "Swift",
    "Node.js", "Express", "NestJS", "Java", "Spring Boot",
    "Python", "Django", "FastAPI", "Flask", "C# / .NET", "Go",
    "PostgreSQL", "MySQL", "MongoDB", "SQLite", "Redis", "Firebase",
    "RabbitMQ", "Apache Kafka", "Amazon S3", "Docker"
  ],

  PROTOCOL_SUGGESTIONS: [
    "HTTPS / REST",
    "HTTPS / JSON",
    "HTTPS / GraphQL",
    "WebSocket",
    "SQL / TCP",
    "gRPC",
    "AMQP",
    "SMTP",
    "SDK / API Interna"
  ],

  COMPONENT_TYPES: [
    "Controller",
    "Service",
    "Repository",
    "Middleware",
    "Componente de interface",
    "Módulo de autenticação",
    "Módulo de usuários",
    "Módulo de notificações",
    "Módulo de relatórios",
    "Adaptador / Gateway",
    "Outro"
  ],

  UML_ELEMENT_KINDS: [
    { value: "class", label: "Classe" },
    { value: "interface", label: "Interface" },
    { value: "abstract", label: "Classe Abstrata" },
    { value: "enum", label: "Enumeração" }
  ],

  UML_VISIBILITIES: [
    { value: "+", label: "+ Público" },
    { value: "-", label: "- Privado" },
    { value: "#", label: "# Protegido" },
    { value: "~", label: "~ Pacote" }
  ],

  UML_REL_TYPES: [
    { value: "association", label: "Associação (usa / refere-se)" },
    { value: "dependency", label: "Dependência (depende de)" },
    { value: "inheritance", label: "Herança (estende / é um)" },
    { value: "implementation", label: "Implementação (implementa interface)" },
    { value: "aggregation", label: "Agregação (contém sem exclusividade)" },
    { value: "composition", label: "Composição (possui ciclo de vida)" }
  ]
};

window.C4B.Utils = {
  escapeHtml: function(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  slugify: function(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item";
  },

  isDatabaseType: function(typeStr) {
    const t = String(typeStr || "").toLowerCase();
    return t.includes("banco") || t.includes("database") || t.includes("armazenamento");
  },

  resolveContainerKind: function(typeStr, nameStr) {
    const t = String(typeStr || "").toLowerCase();
    const n = String(nameStr || "").toLowerCase();
    if (t.includes("banco") || t.includes("database")) return "database";
    if (t.includes("armazenamento") || t.includes("storage") || t.includes("bucket")) return "storage";
    if (t.includes("mobile")) return "mobile";
    if (t.includes("web")) return "web";
    if (t.includes("desktop")) return "desktop";
    if (t.includes("servi") || t.includes("worker") || t.includes("fila")) return "service";

    if (!t || t === "outro") {
      if (n.includes("banco") || n.includes("postgres") || n.includes("mysql") || n.includes("mongo") || n.includes("sqlite") || n.includes("redis")) return "database";
      if (n.includes("s3") || n.includes("bucket") || n.includes("storage") || n.includes("arquivo")) return "storage";
      if (n.includes("mobile") || n.includes("android") || n.includes("ios") || n.includes("flutter") || n.includes("app")) return "mobile";
      if (n.includes("web") || n.includes("site") || n.includes("front") || n.includes("portal") || n.includes("spa")) return "web";
      if (n.includes("desktop")) return "desktop";
      if (n.includes("worker") || n.includes("fila") || n.includes("queue")) return "service";
    }
    return "container";
  },

  formatDateBr: function(date) {
    const d = date instanceof Date ? date : new Date(date || Date.now());
    return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  },

  sanitizeUrl: function(url) {
    const trimmed = String(url || "").trim();
    if (!trimmed) return "";
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return "";
  }
};

import type { Content } from "./types";

/**
 * English — the source language. The wording comes from 7hills.ae, the live
 * site of Seven Hills Trading LLC, and is kept as the company writes it; the
 * other two files translate this one.
 */
export const en: Content = {
  meta: {
    title: "7Hills Trading — Empowering Businesses through Innovative IT solutions",
    description: "Seven Hills Trading LLC, Dubai: system integration, security and technical support built on a portfolio of seven vendors.",
  },
  site: {
    legalName: "Seven Hills Trading LLC",
    address: "Dubai, Business Bay, Parklane Tower, Office No. 1908",
    copyright: "© Copyright 2026 Seven Hills Trading LLC",
  },
  nav: [
    { slug: "products", label: "Products" },
    { slug: "platforms", label: "Platforms" },
    { slug: "services", label: "Services" },
    { slug: "our-partners", label: "Our Partners" },
    { slug: "about-us", label: "About us" },
    { slug: "faq", label: "FAQ" },
  ],
  ui: {
    home: "Home",
    mainNav: "Main navigation",
    keyFigures: "Key figures",
    switchTheme: "Switch theme",
    lightTheme: "Light theme",
    darkTheme: "Dark theme",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    language: "Language",
    sendRequest: "Send a request",
    readMore: "Read more",
    openPlatform: "Open the platform",
    close: "Close",
    closeForm: "Close the form",
    sending: "Sending…",
    backToSite: "Back to the site",
    navigation: "Navigation",
    contacts: "Contacts",
    vendor: "Vendor",
  },
  legal: [
    { label: "Privacy Policy", href: "/ae/docs/privacy-policy.pdf" },
    { label: "Cookie Policy", href: "/ae/docs/cookie-policy.pdf" },
  ],
  hero: {
    kicker: ["Seven Hills Trading LLC", "Dubai, United Arab Emirates"],
    lines: ["7Hills", "Trading."],
    lead: "Empowering Businesses through Innovative IT solutions.",
    action: "Start to Project",
    secondary: "Our portfolio",
    caption: "Dubai · Business Bay",
  },
  indicators: {
    lead: ["We prefer brevity", "and facts."],
    metrics: [
      { value: "1,5", text: ["Years of experience", "on the market"] },
      { value: "35+", text: ["Successful", "projects"] },
      { value: "25+", text: ["Certified engineers", "and developers"] },
    ],
    vendors: { value: "7", text: ["Vendors", "in portfolio"] },
  },
  products: {
    scene: "Products",
    eyebrow: "01 — Products",
    title: ["Explore our portfolio,\nstay ahead in ", "the digital age."],
    lead: "Different products for different solutions for different customers. We want to be your trusted adviser partner.",
    offers: [
      {
        slug: "system-integration",
        label: "System integration",
        title: "Systems that work as one.",
        text: "Optimize your business processes and increase efficiency by integrating systems and working together in a coordinated manner.",
        tags: ["Network", "IP telephony", "Video conferencing", "HSS"],
      },
      {
        slug: "security",
        label: "Security",
        title: "Protection built into the design.",
        text: "Ensuring security in software is crucial to protect sensitive data and prevent unauthorized access.",
        tags: ["Information security", "CCTV", "Fire and security alarms", "ACS"],
      },
      {
        slug: "technical-support",
        label: "Technical support",
        title: "Advice that outlives the handover.",
        text: "Providing expert advice, analysis and recommendations to your organization regarding its information technology and software needs, strategy and optimization.",
        tags: ["Consulting", "Maintenance", "SLA"],
      },
    ],
  },
  approach: {
    scene: "7 pillars of business doing",
    eyebrow: "02 — 7 pillars of business doing",
    title: ["We listen, understand\nand ", "adapt to your needs."],
    lead: "In our journey we use seven pillars of business doing — the reason the company carries its name.",
    pillars: [
      ["01", "Respect", "We never forget the importance of our clients and colleagues in our pursuit of excellence."],
      ["02", "Customer Focus", "We treat all our customers the same. For us, size does not matter, the main thing is trust and understanding."],
      ["03", "Employee satisfaction", "Is our greatest asset. We treat our colleagues with care."],
      ["04", "Development of colleagues", "Development of the company. Speed — fast is better than slow, but quality comes first."],
      ["05", "Passion", "Satisfaction from what we do brings the desire to create further."],
      ["06", "Honesty", "We are honest and fair to colleagues, partners, and customers. Justice and honesty in everything."],
      ["07", "Discipline", "Is in everything we do. We accept responsibility and fulfill all our obligations."],
    ],
    panel: {
      eyebrow: "7Hills Trading be your PARTNER",
      title: "Contact us today to explore how we can elevate your IT landscape.",
      text: "We understand the vital role that IT plays in your business's success, and we are here to support your journey every step of the way.",
    },
  },
  company: {
    scene: "About us",
    eyebrow: "03 — About us",
    statement: ["We serve a demanding market", "that is constantly evolving,", "where needs are translated into strategic advantages."],
    yearValue: "7",
    yearText: "Seven pillars of business doing — and seven vendors in the portfolio, each covered by a certified team.",
    note: "We are proud to say that we have earned a reputation as a reliable IT partner for businesses in various industries. We listen, understand, and adapt to your evolving needs, ensuring that you are always ahead of the technology curve.",
    wordmark: "SEVEN HILLS TRADING LLC",
  },
  platforms: {
    scene: "Platforms",
    eyebrow: "04 — Platforms",
    title: ["Transforming your IT needs\n", "into strategic advantages."],
    lead: "At 7Hills Trading, we are dedicated to transforming your IT needs into strategic advantages. With a robust portfolio of services encompassing product sales.",
    takes: [
      { sector: "Accounting platform", title: "ORCA Assistant: Your All-in-One Accounting Solution", result: "Cloud", metric: "from invoicing to inventory" },
      { sector: "Innovation platform", title: "Platform that helps you find creative solutions to your technical or business problems", result: "TRIZ", metric: "made available for wider use" },
      { sector: "Employee engagement", title: "Your key to unlocking a world of innovation and unparalleled employee engagement", result: "Ideas", metric: "curated, enriched and heard" },
    ],
  },
  partners: {
    scene: "Our Partners",
    eyebrow: "Our Partners",
    title: ["A partner community", "built for interoperability."],
    names: ["KASPERSKY", "HUAWEI", "MÜHLBAUER", "OVD KINEGRAM", "DAHUA", "HID", "TOPPAN", "HPE"],
  },
  cta: {
    scene: "Send a request",
    eyebrow: "05 — 7Hills Trading be your PARTNER",
    title: ["Contact us today\n", "to start the project."],
    text: "Contact us today to explore how we can elevate your IT landscape and help you achieve your strategic goals.",
  },
  footerTagline: ["Empowering Businesses", "through Innovative IT solutions."],
  contact: {
    eyebrow: "Send a request",
    title: "Tell us about the task.",
    intro: "Each request unique and personalized — integration, security, software or support.",
    nameLabel: "Name / Name company",
    namePlaceholder: "Name and company",
    contactLabel: "Email or phone",
    contactPlaceholder: "example@mail.com",
    messageLabel: "Message",
    messagePlaceholder: "Context, systems, timeline, expected outcome…",
    consent: ["I give permission for the processing of my personal data in accordance with the", "Privacy Policy"],
    error: "The request could not be sent. Please try again or write to us at",
    successEyebrow: "Request received",
    successTitle: ["We are already", "reading it."],
    successText: "A Seven Hills Trading specialist will contact you within one business day.",
  },
  pages: {
    aboutUs: {
      eyebrow: "About us",
      title: ["We serve a demanding market", "that is constantly evolving."],
      lead: "We serve a demanding market that is constantly evolving, where needs are translated into strategic advantages.",
      figures: ["1,5 years of experience on the market", "35+ successful projects", "25+ certified engineers and developers", "7 vendors in portfolio"],
      blocks: [
        {
          listTitle: "In figures",
          eyebrow: "A reliable IT partner",
          title: ["We listen, understand\nand ", "adapt."],
          text: [
            "We understand the vital role that IT plays in your business's success, and we are here to support your journey every step of the way. We listen, understand, and adapt to your evolving needs, ensuring that you are always ahead of the technology curve.",
            "We are proud to say that we have earned a reputation as a reliable IT partner for businesses in various industries.",
          ],
        },
        {
          listTitle: "7 pillars of business doing",
          eyebrow: "Why Seven Hills",
          title: ["Seven pillars.\n", "Seven vendors."],
          text: [
            "In our journey we use 7 pillars of business doing. They are the reason the company carries its name, and the reason the portfolio stays deliberately small: each solution should be covered by a professional person, plus one for reservation.",
            "Now we have 25+ professional persons who can implement and support many different solution from our vendors.",
          ],
        },
      ],
    },
    products: {
      eyebrow: "Products",
      title: ["Different products", "for different solutions."],
      lead: "Different products for different solutions for different customers. As company we want to be your trusted adviser partner and offer best solutions from top-quality vendors from our portfolio.",
      blocks: [
        {
          listTitle: "System integration",
          list: [
            "Network — connecting various software, hardware, and network components to enable them to communicate and share data.",
            "IP telephony — it helps create a unified and coherent ecosystem where different components can work together efficiently.",
            "Video conferencing — focusing on audio and video conferencing, we exert great effort in optimizing the design and functions of our products.",
            "HSS — hardware and software systems for monitoring the quality of network operation.",
          ],
          eyebrow: "Systems that work together",
          title: ["One coordinated\n", "technology contour."],
          text: ["Optimize your business processes and increase efficiency by integrating systems and working together in a coordinated manner."],
        },
        {
          listTitle: "Security",
          list: [
            "Information security systems — implementing various measures such as encryption, authentication, and access controls.",
            "CCTV — improve operational efficiency and assist business analysis.",
            "Fire and security alarms — helps identify and eliminate security vulnerabilities or prevent tragic consequences.",
            "ACS & Analytics systems — following secure coding practices and conducting thorough testing.",
          ],
          eyebrow: "Protecting what matters",
          title: ["Sensitive data\n", "stays protected."],
          text: [
            "Ensuring security in software is crucial to protect sensitive data and prevent unauthorized access.",
            "Regular vulnerability assessments and patch management are also important to address potential security weaknesses.",
          ],
        },
      ],
      nextStep: {
        listTitle: "Technical support",
        listText: ["Providing expert advice, analysis and recommendations to your organization regarding its information technology and software needs, strategy and optimization."],
        eyebrow: "Next step",
        title: ["Each request\n", "unique and personalized."],
        text: ["We are not mass-market company. We are integrator and our customers come to us for complex solution. Tell us the context and we will propose the next step."],
        action: "Send a request",
      },
    },
    services: {
      eyebrow: "Services",
      title: ["Services at any", "complexity level."],
      lead: "Different products for different solutions for different customers. As company we want to be your trusted adviser partner and offer best solutions from top-quality vendors from our portfolio.",
      blocks: [
        {
          listTitle: "System integration",
          list: [
            "Supply and service of hardware and software solutions from leading global manufacturers",
            "Development and implementation of complex information systems",
            "Construction and maintenance of communication infrastructure",
            "Professional IT consulting, outsourcing and audit",
            "Information Security services",
          ],
          eyebrow: "Before the work starts",
          title: ["We advise first,\n", "then we build."],
          text: ["Our team will help you provide services such as system integration of any complexity and advise you before starting work."],
        },
        {
          listTitle: "Support & Maintenance",
          list: [
            "Support & Maintenance — we provide continuous support and maintenance to keep your solutions running smoothly.",
            "Improving the quality of services provided — our technical specialists regularly undergo training and have an extensive range of certification.",
            "Adapt to change — we adapt to changes and challenges as they arise and provide timely assistance if any questions arise.",
          ],
          eyebrow: "Software development services",
          title: ["From a simple application\n", "to an intricate platform."],
          text: [
            "Our experienced team of developers excels in crafting software solutions that span the entire complexity spectrum. Whether you're looking for a simple application, a complex system, or an intricate platform, we've got the expertise to bring your vision to life.",
            "We understand that one size doesn't fit all. That's why we approach each project with a tailored mindset. We work closely with you to understand your unique requirements, ensuring that the end product aligns perfectly with your goals.",
            "Our commitment to your success extends beyond implementation or development.",
          ],
        },
      ],
    },
    platforms: {
      eyebrow: "Platforms",
      title: ["Turning IT needs", "into strategic advantages."],
      lead: "At 7Hills Trading, we are dedicated to transforming your IT needs into strategic advantages. With a robust portfolio of services encompassing product sales.",
      benefitsLabel: "ORCA",
      benefits: [
        ["User-Friendly", "ORCA Assistant's intuitive interface makes it accessible to all team members, regardless of their accounting expertise."],
        ["Cloud-Based", "Access your financial data from anywhere, at any time. No complex installations or data security concerns; we've got you covered."],
        ["Scalable", "ORCA Assistant grows with your business, adapting to your changing needs whether you're just starting out or expanding rapidly."],
      ],
      blocks: [
        {
          listTitle: "Comprehensive accounting ecosystem",
          list: ["Invoicing", "Purchases", "Payroll preparation", "Transaction management", "Inventory management", "Organization of catalogs"],
          eyebrow: "ORCA Assist",
          title: ["Your all-in-one\n", "accounting solution."],
          text: [
            "ORCA Assistant is a versatile platform that simplifies and automates your accounting tasks. Versatile tool that streamlines your operations and empowers you to make informed decisions.",
            "Streamline your accounting by eliminating manual processes and increasing efficiency and accuracy.",
          ],
          action: "Start with ORCA",
          href: "https://orca-assist.com",
        },
        {
          listTitle: "Why it works",
          list: [
            "Individual or team — it doesn't matter if you want to drive innovation in your organization.",
            "Time to value — no need for organizational changes or activities.",
            "No skills needed — accessible and understandable self-service toolset.",
            "Enablement — problem-solving skills development without long-term learning.",
          ],
          eyebrow: "EveryCa",
          title: ["Creative solutions\n", "to technical problems."],
          text: [
            "Platform that helps you find creative solutions to your technical or business problems.",
            "Our mission is to make TRIZ methodology available for wider use. We believe that everyone should have access to the tools and techniques that drive innovation and help solve complex problems.",
          ],
          action: "Start with EveryCa",
          href: "https://everyca.io/",
        },
        {
          listTitle: "Common problems in today's corporate world",
          list: [
            "Employees do not believe that they will be heard by their superiors.",
            "Employees will most often remain silent about new ideas.",
            "They doubt whether management values their contributions.",
            "Leaders are often overwhelmed with countless ideas and may lack the strategic context needed to make effective decisions.",
            "There are not enough tools to convey and effectively present your own idea to be heard.",
          ],
          eyebrow: "7Hills Idea Platform",
          title: ["Unlocking a world\n", "of innovation."],
          text: [
            "Your key to unlocking a world of innovation and fostering unparalleled employee engagement within your organization.",
            "By making the process of idea submission effortless and encouraging collaboration, we turn your workforce into a wellspring of innovation. Each idea is meticulously curated, ensuring that it aligns with your company's strategic goals, and the platform enriches it with the strategic information that leaders need to make informed decisions.",
          ],
          action: "Start with 7Hills Idea",
          href: "https://idea.7hills.cz/",
        },
      ],
    },
    partners: {
      eyebrow: "Our Partners",
      title: ["A partner community", "built for interoperability."],
      lead: "We are part of a partner community designed to provide interoperability between third-party products and services, allowing solutions to achieve higher levels of quality.",
      block: {
        listTitle: "Portfolio",
        eyebrow: "Why only seven",
        title: ["Each solution covered\n", "by a professional person."],
        text: [
          "To be a best provider of different solutions from our vendors we should have best professional team. Just look in portfolio of our vendors and you will understood that each solution should be covered by professional person +1 for reservation.",
          "Now we have 25+ professional persons who can implement and support many different solution from our vendors.",
        ],
      },
      vendors: [
        ["HUAWEI", "As a leading global provider of ICT infrastructure and smart devices. Huawei is an active member of and major contributor to open source communities like Rust and standards organizations such as ISO, ITU-T, 3GPP, and IETF."],
        ["Muhlbauer", "One-stop-shop technology partner for the production and personalization of cards, passports and RFID applications worldwide. More than 100 different highly sophisticated production systems in combination with intelligent software solutions."],
        ["OVD KINEGRAM", "Global leader in protecting identities. Based in Zug/Switzerland, specializes in the design, production and supply of the KINEGRAM optical security feature to protect government documents and banknotes."],
        ["Dahua", "Dahua Technology is a world-leading video-centric smart IoT solution and service provider, committed to its mission of enabling a safer society and smarter living."],
        ["HID", "Empowering Access Everywhere. People use HID technology to open doors, enter countries, access digital networks, verify transactions and track assets — with smart cards, mobile IDs, passports and biometric readers."],
        ["TOPPAN", "Dedicated to providing secure end-to-end solutions. Toppan Gravity aims at developing the next generation of virtual and physical security documents for the payment and identity industries."],
        ["HPE", "Hewlett Packard Enterprise is a global leader in information technology, offering a wide range of products and services for managing information, data storage, networking infrastructure, cloud solutions, data analytics, and cybersecurity."],
        ["Kaspersky", "As a global cybersecurity company, Kaspersky provides advanced security solutions and services to protect individuals, businesses, and critical infrastructure from evolving digital threats."],
      ],
    },
    faq: {
      eyebrow: "FAQ",
      title: ["Questions we are", "asked most often."],
      lead: "Support, portfolio, pricing and service levels — the answers Seven Hills Trading gives before a project starts.",
      questionsTitle: "Questions",
      items: [
        {
          question: "What does it mean support from Seven Hills Trading?",
          answer: [
            "We can support all hardware and software solutions what we have installed on customer side by our self service team or we can buy additional technical support from vendor.",
            "Different critical system should have different level of support. We can help to choose best decision from budget and quality perspective.",
          ],
        },
        {
          question: "Why company portfolio just have 7 vendors?",
          answer: [
            "To be a best provider of different solutions from our vendors we should have best professional team. Just look in portfolio of our vendors and you will understood that each solution should be covered by professional person +1 for reservation.",
            "Now we have 25+ professional persons who can implement and support many different solution from our vendors.",
          ],
        },
        {
          question: "Why company have name – Seven Hills?",
          answer: ["In our journey we use 7 pillars of business doing: respect, customer focus, employee satisfaction, development of colleagues, passion, honesty and discipline."],
        },
        {
          question: "Why you not public any prices list of the products?",
          answer: ["We are not mass-market company. We are integrator and our customers come to us for complex solution. And some time the requests very huge but interested for us from resolving side. Each request unique and personalized."],
        },
        {
          question: "What cost calculation of maintenance you use?",
          answer: [
            "Each product or solution have different support time and cost. In totally we can say that cost of maintenance have different variant and started from vendor rules.",
            "We can help to choose best variant and organize maintenance by our self or and some part from vendor.",
          ],
        },
        {
          question: "What support you can arrange for customer?",
          answer: ["It is always depending on how the services are critical for customer. We have different variant of SLA’s."],
        },
      ],
      closing: {
        listTitle: "7 pillars of business doing",
        eyebrow: "Still open",
        title: ["Each request\n", "unique and personalized."],
        text: ["We are not mass-market company. We are integrator and our customers come to us for complex solution. If the answer you need is not here, describe the context and we will come back with the next step."],
      },
    },
    request: {
      eyebrow: "Send a request",
      title: ["Tell us about", "the task."],
      lead: "Integration, security, software or support — describe the context and we will propose the next step.",
      helpfulTitle: "Helpful to include",
      helpful: ["Context and goal of the project", "Current systems and constraints", "Timeline and the expected outcome"],
    },
  },
};

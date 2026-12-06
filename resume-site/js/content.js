/* ==========================================================================
   SITE CONTENT — edit this file to update the website.
   Nothing else needs to change for text, roles or media.
   ========================================================================== */

window.SITE = {
  name: "Ben Tan Jia Shen",
  title: "AI Engineer & Scientist",
  fields: ["Robotics", "IoT", "Aircraft", "Logistics"],

  /* ---- Careers (newest first) -------------------------------------------
     logo:  path to a logo image, or "" to show the company name as text.
     cover: card artwork: "night" | "statues" | "sky" or an image path.
     media: shown in the company detail view. The first item is the large
            featured slot; the rest form the gallery.
       { type: "image",   src: "assets/careers/<folder>/photo.jpg", caption: "..." }
       { type: "video",   src: "assets/careers/<folder>/clip.mp4",  caption: "..." }
       { type: "youtube", src: "https://www.youtube.com/embed/VIDEO_ID", caption: "..." }
     Leave src empty ("") to show a placeholder box.
     initiative: optional extra block shown under the responsibilities.
  ------------------------------------------------------------------------- */
  careers: [
    {
      id: "beyondsoft",
      company: "Beyondsoft (International)",
      short: "Beyondsoft",
      logo: "assets/logos/beyondsoft.png",
      role: "AI Consultant / AI Solution Architect",
      period: "July 2026 – Present",
      location: "Singapore",
      sector: "Enterprise & industrial AI consulting",
      summary:
        "AI Solution Architect / AI Consultant specialising in enterprise AI, automation and intelligent systems. " +
        "Advising C-suite and senior stakeholders, identifying high-impact AI opportunities, shaping solutions " +
        "and supporting business development and client engagements.",
      highlights: [
        { label: "C-suite Advisory", text: "Prioritising AI opportunities with MECE, 80/20 and 2×2 frameworks" },
        { label: "Ideation to Production", text: "Use cases, architectures, business cases and rapid POCs" },
        { label: "Risk-managed AI", text: "Measurable outcomes and controlled failure boundaries per POC" },
        { label: "Roadmaps & Proposals", text: "Short- and long-term AI roadmaps aligned with stakeholders" }
      ],
      bullets: [
        "Advised C-suite and senior stakeholders across enterprise and industrial clients to identify, structure and prioritise value-added AI opportunities across the value chain, using MECE, 80/20, 2×2 prioritisation and other strategic frameworks to isolate high-impact, high-volume and low-risk opportunities.",
        "Led AI engagements from ideation to production, translating business pain points into feasible AI use cases, solution architectures, business cases and rapid POCs, before guiding successful concepts through engineering, deployment, adoption and scale.",
        "Applied a value-driven, risk-managed approach to AI transformation, defining measurable outcomes, success criteria and controlled failure boundaries for each POC/production system to validate feasibility and business value early while minimising investment and execution risk.",
        "Bridged business development, consulting and technical delivery, engaging clients to shape opportunities, establish short- and long-term AI roadmaps and proposals, align stakeholders, and architect practical solutions across agentic AI, LLMs, RAG, computer vision, automation and intelligent systems."
      ],
      cover: "sky",
      media: [
        { type: "image", src: "", caption: "Featured picture or video" },
        { type: "image", src: "", caption: "Project picture" },
        { type: "video", src: "", caption: "Demo video" },
        { type: "image", src: "", caption: "Team / event" }
      ]
    },
    {
      id: "govtech",
      company: "GovTech Singapore",
      short: "GovTech",
      logo: "assets/logos/govtech.jpg",
      role: "Programme Manager (Enterprise AI)",
      period: "December 2025 – June 2026",
      location: "Singapore",
      sector: "Public sector ICT",
      summary:
        "Led enterprise AI programmes at the Government Technology Agency: agentic AI assistants, multi-agent " +
        "architectures and IoT analytics for GovTech and whole-of-government workflows.",
      highlights: [
        { label: "Agentic AI Assistants", text: "Intranet and Slack assistants with Glean integration" },
        { label: "Multi-agent Architectures", text: "Categorisation, validation, compliance, testing and orchestration" },
        { label: "Prototype to Production", text: "Figma Make prototypes shipped via Rabbit Deploy and GovPaaS" },
        { label: "IoT Occupancy Analytics", text: "Sensor data and utilisation modelling to optimise space" }
      ],
      bullets: [
        "Led development of agentic AI systems for enterprise workflows, including intranet chatbots and Slack-based assistants with Glean integration, enabling AI-assisted knowledge retrieval and workflow automation.",
        "Designed and implemented multi-agent architectures for categorisation, validation, compliance, testing, debugging and orchestration of enterprise AI systems.",
        "Built and deployed AI prototypes using Figma Make and transitioned them into production applications via Rabbit Deploy or GovPaaS, accelerating end-to-end AI product lifecycles.",
        "Developed API-integrated IoT solutions for room occupancy analytics, combining sensor data with utilisation modelling to optimise space usage and operational efficiency.",
        "Led ITSM system improvement within GovTech and WoG environments, integrating agentic AI into workflow processes to improve support system responsiveness and accuracy."
      ],
      initiative: {
        title: "Responsible AI Initiative",
        text: "Contributed to the development and operationalisation of Responsible AI frameworks and assurance mechanisms for Generative AI systems, focusing on security, reliability, scalability and production readiness.",
        bullets: [
          "Designed AI assurance and validation frameworks to evaluate model safety, reliability and performance before deployment",
          "Developed security testing methods covering prompt injection, jailbreaks, instruction manipulation and tool misuse",
          "Established automated evaluation pipelines (CI/CD) for robustness, factual consistency and Responsible AI compliance",
          "Defined governance controls, monitoring and risk mitigation for secure, scalable GenAI deployment"
        ]
      },
      cover: "night",
      media: [
        { type: "image", src: "assets/careers/govtech/initiative-02.jpg", caption: "Responsible AI Initiatives", fit: "contain" },
        { type: "image", src: "", caption: "Project picture" },
        { type: "video", src: "", caption: "Demo video" },
        { type: "image", src: "", caption: "Team / event" }
      ]
    },
    {
      id: "st-engineering",
      company: "ST Engineering",
      short: "ST Engineering",
      logo: "assets/logos/st-engineering.jpg",
      role: "Senior R&D Engineer (Applied AI)",
      period: "September 2020 – November 2025",
      location: "Singapore",
      sector: "Aerospace",
      summary:
        "Led digital MRO and robotics initiatives in aerospace, including drilling robots, UAV cleaning systems and " +
        "automated inspection, working closely with Airbus, Boeing, vendors and overseas partners. Delivered AI defect " +
        "detection and automated sorting prototypes, secured patents, and mentored junior engineers on AI and robotics.",
      highlights: [
        { label: "Vision & Robotics", text: "UAV surface cleaning (+50% efficiency), defect detection (~80% accuracy)" },
        { label: "Automated Sorting", text: "2D/3D vision cut processing time and cost by ~50%" },
        { label: "Predictive Maintenance", text: "ML models cut operational costs by ~30%" },
        { label: "Digital MRO", text: "AGVs, drilling robots and inspection in the Airbus/Boeing ecosystem" }
      ],
      bullets: [
        "Developed AI systems for object recognition, acoustic anomaly detection and human–machine interfaces (HMI) across aerospace and manufacturing applications, improving operational efficiency by ~30%.",
        "Engineered computer vision and robotics systems for aircraft inspection and automation, including UAV-based surface cleaning (50% efficiency improvement) and defect detection systems (~80% accuracy).",
        "Built 2D/3D vision-based automated sorting systems, reducing processing time and operational cost by ~50% while maintaining traceability and industrial standards.",
        "Developed predictive maintenance models using statistical and machine learning techniques, improving maintenance planning accuracy and reducing operational costs by ~30%.",
        "Contributed to industrial digital MRO systems (Airbus/Boeing ecosystem), including AGVs, drilling robots and inspection automation platforms; explored LLM + VQA applications for maintenance decision support."
      ],
      initiative: {
        title: "AI & Robotics Centre of Excellence",
        text: "Contributed to the establishment of a cross-functional Centre of Excellence focused on AI, robotics and advanced engineering, partnering with software, hardware, robotics and research teams to identify high-value use cases and accelerate adoption.",
        bullets: [
          "Coordinated technical initiatives across engineering disciplines to speed up solution development and deployment",
          "Drove capability building that reduced dependence on external vendors for AI and robotics expertise",
          "Supported technology evaluation, prototyping and transition of R&D outcomes into operations",
          "Facilitated knowledge sharing and technology transfer across business units"
        ]
      },
      cover: "statues",
      media: [
        { type: "image", src: "assets/careers/st-engineering/initiative-01.jpg", caption: "AI & Robotics Centre of Excellence" },
        { type: "image", src: "", caption: "Project picture" },
        { type: "video", src: "", caption: "Demo video" },
        { type: "image", src: "", caption: "Team / event" }
      ]
    }
  ],

  /* ---- Education --------------------------------------------------------- */
  education: [
    {
      school: "Singapore University of Technology & Design",
      logo: "assets/logos/sutd.jpg",
      degree: "Master of Engineering (Computer Science)",
      period: "January 2023 – August 2025",
      points: [
        "Information Systems Technology and Design, specialised in Artificial Intelligence and Machine Learning",
        "EDB-IPP Scholar",
        "Research: An Explainable Hybrid Machine Vision Model for Highly Regulated Industries",
        "GPA 4.5 / 5.0"
      ]
    },
    {
      school: "University of Glasgow",
      logo: "assets/logos/glasgow.jpg",
      degree: "Bachelor of Aeronautical Engineering, Second Upper Class Honours",
      period: "September 2018 – May 2020",
      points: [
        "Partner university of the Singapore Institute of Technology",
        "Research: Urban Precision Pest Control with Autonomous High-Pressure Spray Drones"
      ]
    },
    {
      school: "Nanyang Polytechnic",
      logo: "assets/logos/nyp.jpg",
      degree: "Diploma in Aeronautical and Aerospace Technology",
      period: "April 2013 – May 2016",
      points: ["Director's List, AY 2013–2016"]
    }
  ],

  /* ---- Skills & Tools ---------------------------------------------------- */
  skills: [
    { group: "AI / Machine Learning", items: ["TensorFlow", "LangChain", "RAG pipelines", "Prompt engineering", "Computer vision", "Multimodal AI (VQA)"] },
    { group: "MLOps & Model Lifecycle", items: ["Google Vertex AI", "Training & evaluation", "Pipelines", "Model monitoring"] },
    { group: "Programming & Data", items: ["Python", "SQL", "R", "Feature engineering", "Statistical modelling", "API integration"] },
    { group: "Prototyping & Automation", items: ["Figma", "Figma Make", "Google NotebookLM"] },
    { group: "Dev Environment & AI Tooling", items: ["Jupyter", "PyCharm", "VS Code", "Ollama", "Claude Code"] },
    { group: "Data Visualisation", items: ["Power BI", "Tableau"] },
    { group: "Engineering & Simulation", items: ["MATLAB", "ANSYS Fluent (CFD)", "Abaqus"] },
    { group: "Enterprise Workflow", items: ["ServiceNow", "Jira", "Confluence", "GitHub", "Slack + Glean"] }
  ],
  /* How I take AI from prototype to production. steps = the approach, in order. */
  deployment: [
    {
      name: "Low-code / No-code",
      use: "Fastest path from idea to a working product",
      tools: ["Figma Make", "Claude Code", "Rabbit Deploy", "GovPaaS", "n8n", "Workato"],
      steps: ["Build POC", "Connect APIs", "Configure workflows", "Deploy to managed platform"]
    },
    {
      name: "Containerised",
      use: "Portable, scalable services",
      tools: ["Docker", "Docker Compose", "AWS ECR", "ECS", "Fargate", "Kubernetes"],
      steps: ["Develop application", "Package as Docker image", "Push to ECR", "Deploy on ECS / Fargate or Kubernetes"]
    },
    {
      name: "Serverless / Event-driven",
      use: "Pay-per-use workloads triggered on demand",
      tools: ["AWS Lambda", "SQS", "API Gateway", "EventBridge", "RDS", "S3"],
      steps: ["Trigger by API, event or schedule", "Process in Lambda", "Store in database or object storage"]
    },
    {
      name: "On-premises / Private infrastructure",
      use: "Models and data stay inside the organisation",
      tools: ["Local GPU servers", "Ollama", "GGUF models", "gpt-oss", "Gemma", "Local LLM inference"],
      steps: ["Host models on internal infrastructure", "Run application services", "Expose through internal APIs"]
    }
  ],

  certifications: [
    "AI Singapore – AI & Data Science Programme",
    "IBM Machine Learning / Data Science Professional Certificate",
    "Google Data Analytics Certificate",
    "Lean Six Sigma Green Belt",
    "Critical Thinking",
    "Contract Law for Non-Legal Professionals"
  ],

  /* ---- Connect ---------------------------------------------------------- */
  connect: {
    email: "Jiash3n@hotmail.com",
    linkedin: "https://www.linkedin.com/in/bentanjiashen/",
    github: "https://github.com/SlayyyyTheCode",
    portfolio: "https://slayyyythecode.github.io/Portfolio-/"
  }
};

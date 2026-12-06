/* ==========================================================================
   SITE CONTENT — edit this file to update the website.
   Nothing else needs to change for text, roles or media.
   ========================================================================== */

window.SITE = {
  name: "Ben",
  title: "AI Engineer & Scientist",
  fields: ["Robotics", "IoT", "Aircraft", "Logistics"],

  /* ---- Careers ----------------------------------------------------------
     media: list of items shown in the company detail view.
       { type: "image",   src: "assets/careers/<folder>/photo.jpg", caption: "..." }
       { type: "video",   src: "assets/careers/<folder>/clip.mp4",  caption: "..." }
       { type: "youtube", src: "https://www.youtube.com/embed/VIDEO_ID", caption: "..." }
     Leave src empty ("") to show a placeholder box.
     The first item is the large featured slot; the rest form the gallery.
  ------------------------------------------------------------------------- */
  careers: [
    {
      id: "beyondsoft",
      company: "Beyondsoft, GovTech, ST Engineering",
      role: "AI Solution Architect",
      period: "July 2026 – Present",
      location: "Singapore",
      summary:
        "AI Solution Architect / AI Consultant specialising in enterprise AI, automation and intelligent systems. " +
        "Experienced in advising C-suite and senior stakeholders, identifying high-impact AI opportunities, shaping solutions " +
        "and supporting business development and client engagements. Technical background includes agentic AI, LLMs, RAG, " +
        "computer vision, robotics and end-to-end AI solution delivery.",
      highlights: [
        { label: "C-suite Advisory", text: "Guiding senior stakeholders on enterprise AI strategy" },
        { label: "AI Opportunity Shaping", text: "Finding high-impact use cases and shaping solutions" },
        { label: "Business Development", text: "Supporting client engagements and proposals" },
        { label: "Agentic AI & LLMs", text: "RAG, computer vision and end-to-end delivery" }
      ],
      cover: "night", // card artwork: "night" | "statues" | "sky" or an image path
      media: [
        { type: "image", src: "", caption: "Featured picture or video" },
        { type: "image", src: "", caption: "Project picture" },
        { type: "video", src: "", caption: "Demo video" },
        { type: "image", src: "", caption: "Team / event" }
      ]
    },
    {
      id: "st-engineering",
      company: "ST Engineering",
      role: "Senior R&D Engineer (Applied AI)",
      period: "September 2020 – November 2025",
      location: "Singapore",
      summary:
        "I have led digital MRO and robotics initiatives, including drilling robots, UAV cleaning systems and automated " +
        "inspections, achieving up to 50% cost and time savings and ~SGD 500K annual savings through predictive maintenance. " +
        "I have worked closely with Airbus, Boeing, vendors and overseas partners to deliver AI and automation solutions, " +
        "while driving MoUs and technology roadmaps to align R&D with commercialisation goals. Beyond project execution, " +
        "I have supported teams by delivering prototypes such as AI defect detection and automated sorting systems, " +
        "authoring ISO/HIRA/technical documents and securing patents to protect IP. I also mentor junior engineers on AI, " +
        "robotics and process optimisation, strengthening team capability and knowledge transfer.",
      highlights: [
        { label: "Digital MRO & Robotics", text: "Drilling robots, UAV cleaning and automated inspection" },
        { label: "Predictive Maintenance", text: "~SGD 500K annual savings, up to 50% cost and time cut" },
        { label: "Industry Partners", text: "Delivered with Airbus, Boeing and overseas partners" },
        { label: "Patents & IP", text: "Secured patents and authored ISO/HIRA documents" }
      ],
      cover: "statues",
      media: [
        { type: "image", src: "", caption: "Featured picture or video" },
        { type: "image", src: "", caption: "Project picture" },
        { type: "video", src: "", caption: "Demo video" },
        { type: "image", src: "", caption: "Team / event" }
      ]
    }
  ],

  /* ---- Connect ---------------------------------------------------------- */
  connect: {
    email: "Jiash3n@hotmail.com",                              // Connect button becomes a mailto link
    linkedin: "https://www.linkedin.com/in/bentanjiashen/",
    github: "",                                                // e.g. "https://github.com/your-username"
    portfolio: "https://slayyyythecode.github.io/Portfolio-/"
  }
};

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
      company: "Beyondsoft GovTech",
      role: "Your Role Title",
      period: "Start – End",
      location: "Singapore",
      summary:
        "A short summary of what you did at Beyondsoft GovTech: the team, the problems you owned and the impact you made.",
      highlights: [
        { label: "Highlight one", text: "Short description of the work" },
        { label: "Highlight two", text: "Short description of the work" },
        { label: "Highlight three", text: "Short description of the work" },
        { label: "Highlight four", text: "Short description of the work" }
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
      role: "Your Role Title",
      period: "Start – End",
      location: "Singapore",
      summary:
        "A short summary of what you did at ST Engineering: the systems you worked on, the tools you used and what shipped.",
      highlights: [
        { label: "Highlight one", text: "Short description of the work" },
        { label: "Highlight two", text: "Short description of the work" },
        { label: "Highlight three", text: "Short description of the work" },
        { label: "Highlight four", text: "Short description of the work" }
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
    email: "",     // e.g. "you@example.com" — the Connect button becomes a mailto link
    linkedin: "",  // full URL
    github: ""     // full URL
  }
};

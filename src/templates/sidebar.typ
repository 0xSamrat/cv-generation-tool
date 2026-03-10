#let cv = json.decode(sys.inputs.at("data"))
#let accent = sys.inputs.at("accent", default: "#1e3a5f")
#let accent-color = rgb(accent)

#set page(margin: 0pt)
#set text(font: "Noto Sans", size: 9pt, fill: rgb("#333333"))
#set par(leading: 0.6em)

#let sidebar-width = 5.8cm
#let main-width = 100% - sidebar-width

// ── Helper: sidebar section ─────────────────────────────
#let sidebar-section(title, body) = {
  v(10pt)
  text(size: 10pt, weight: "bold", fill: white, tracking: 0.3pt)[#upper(title)]
  v(4pt)
  line(length: 100%, stroke: 0.5pt + rgb("#ffffff55"))
  v(4pt)
  body
}

// ── Helper: main section ────────────────────────────────
#let main-section(title) = {
  v(10pt)
  text(size: 11pt, weight: "bold", fill: accent-color)[#title]
  v(2pt)
  line(length: 100%, stroke: 0.5pt + rgb("#dddddd"))
  v(4pt)
}

#grid(
  columns: (sidebar-width, main-width),

  // ═══ SIDEBAR ══════════════════════════════════════════
  block(
    width: 100%,
    height: 100%,
    fill: accent-color,
    inset: (x: 16pt, top: 24pt, bottom: 16pt),
  )[
    #set text(fill: white, size: 8.5pt)

    // Name
    #text(size: 16pt, weight: "bold")[#cv.contact.name]
    #v(12pt)

    // Contact
    #sidebar-section("Contact")[
      #cv.contact.email #linebreak()
      #cv.contact.phone #linebreak()
      #cv.contact.location
      #if cv.contact.at("linkedin", default: "") != "" [
        #linebreak() #cv.contact.linkedin
      ]
      #if cv.contact.at("github", default: "") != "" [
        #linebreak() #cv.contact.github
      ]
      #if cv.contact.at("website", default: "") != "" [
        #linebreak() #cv.contact.website
      ]
    ]

    // Skills
    #if cv.skills.len() > 0 {
      sidebar-section("Skills")[
        #for skill in cv.skills {
          [• #skill #linebreak()]
        }
      ]
    }

    // Languages
    #if cv.languages.len() > 0 {
      sidebar-section("Languages")[
        #for lang in cv.languages {
          [• #lang #linebreak()]
        }
      ]
    }

    // Certifications
    #if cv.certifications.len() > 0 {
      sidebar-section("Certifications")[
        #for cert in cv.certifications {
          [• #cert #linebreak()]
        }
      ]
    }
  ],

  // ═══ MAIN CONTENT ═════════════════════════════════════
  block(
    width: 100%,
    inset: (x: 20pt, top: 24pt, bottom: 16pt),
  )[
    // Summary
    #if cv.summary != "" {
      main-section("Summary")
      text[#cv.summary]
    }

    // Experience
    #if cv.experience.len() > 0 {
      main-section("Experience")
      for job in cv.experience {
        grid(
          columns: (1fr, auto),
          text(weight: "bold")[#job.title],
          text(size: 8pt, fill: rgb("#888888"))[#job.startDate -- #job.endDate],
        )
        text(size: 8.5pt, fill: rgb("#666666"))[#job.company #if job.location != "" [, #job.location]]
        v(2pt)
        for bullet in job.bullets {
          block(inset: (left: 10pt))[• #bullet]
        }
        v(6pt)
      }
    }

    // Education
    #if cv.education.len() > 0 {
      main-section("Education")
      for edu in cv.education {
        grid(
          columns: (1fr, auto),
          text(weight: "bold")[#edu.degree in #edu.field],
          text(size: 8pt, fill: rgb("#888888"))[#edu.startDate -- #edu.endDate],
        )
        text(size: 8.5pt)[#edu.institution]
        if edu.at("gpa", default: "") != "" {
          text(size: 8pt)[ — GPA: #edu.gpa]
        }
        if edu.at("notes", default: "") != "" {
          block(inset: (left: 10pt))[#text(size: 8pt)[#edu.notes]]
        }
        v(6pt)
      }
    }

    // Projects
    #if cv.projects.len() > 0 {
      main-section("Projects")
      for proj in cv.projects {
        text(weight: "bold")[#proj.name]
        if proj.at("url", default: "") != "" {
          text(size: 8pt, fill: rgb("#888888"))[ — #proj.url]
        }
        linebreak()
        text[#proj.description]
        if proj.technologies.len() > 0 {
          block(inset: (left: 10pt))[
            #text(size: 8pt, fill: rgb("#666666"))[Tech: #proj.technologies.join(", ")]
          ]
        }
        v(6pt)
      }
    }
  ],
)

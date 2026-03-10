#let cv = json.decode(sys.inputs.at("data"))

#set page(margin: (x: 1.6cm, y: 1.4cm))
#set text(font: "Liberation Serif", size: 9.5pt, fill: rgb("#222222"))
#set par(leading: 0.65em)
#set document(title: cv.contact.name + " — CV", author: cv.contact.name)

// ── Header ──────────────────────────────────────────────
#align(center)[
  #text(size: 20pt, weight: "bold")[#cv.contact.name]
  #if cv.contact.at("title", default: "") != "" [
    #v(2pt)
    #text(size: 10pt, fill: rgb("#444444"))[#cv.contact.title]
  ]
  #v(4pt)
  #line(length: 40%, stroke: 1pt + rgb("#333333"))
  #v(4pt)
  #text(size: 8.5pt, fill: rgb("#333333"))[
    #cv.contact.email
    #h(6pt) | #h(6pt)
    #cv.contact.phone
    #h(6pt) | #h(6pt)
    #cv.contact.location
  ]
  #v(2pt)
  #text(size: 8.5pt, fill: rgb("#333333"))[
    #if cv.contact.at("linkedin", default: "") != "" [#link(cv.contact.linkedin)[#cv.contact.linkedin]]
    #if cv.contact.at("github", default: "") != "" [
      #h(6pt) | #h(6pt) #link(cv.contact.github)[#cv.contact.github]
    ]
    #if cv.contact.at("website", default: "") != "" [
      #h(6pt) | #h(6pt) #link(cv.contact.website)[#cv.contact.website]
    ]
  ]
]
#v(8pt)

// ── Helper: section heading ─────────────────────────────
#let section(title) = {
  v(10pt)
  text(size: 11pt, weight: "bold", tracking: 0.3pt)[#upper(title)]
  v(2pt)
  line(length: 100%, stroke: 0.75pt + rgb("#333333"))
  v(4pt)
}

// ── Summary ─────────────────────────────────────────────
#if cv.summary != "" {
  section("Summary")
  text[#cv.summary]
}

// ── Education (first for academic) ──────────────────────
#if cv.education.len() > 0 {
  section("Education")
  for edu in cv.education {
    block(breakable: false)[
      *#edu.degree in #edu.field* #h(1fr) #text(size: 8.5pt, fill: rgb("#555555"))[#edu.startDate -- #edu.endDate]
      #linebreak()
      #text[#edu.institution]
      #if edu.at("gpa", default: "") != "" {
        text(size: 8.5pt)[ — GPA: #edu.gpa]
      }
      #if edu.at("notes", default: "") != "" {
        block(inset: (left: 12pt))[#text(size: 8.5pt)[#edu.notes]]
      }
    ]
    v(6pt)
  }
}

// ── Experience ──────────────────────────────────────────
#if cv.experience.len() > 0 {
  section("Experience")
  for job in cv.experience {
    block(breakable: false)[
      *#job.title*, #job.company #h(1fr) #text(size: 8.5pt, fill: rgb("#555555"))[#job.startDate -- #job.endDate]
      #if job.location != "" {
        linebreak()
        text(size: 8.5pt, fill: rgb("#555555"))[#job.location]
      }
      #v(2pt)
      #for bullet in job.bullets {
        block(inset: (left: 12pt))[- #bullet]
      }
    ]
    v(6pt)
  }
}

// ── Projects ────────────────────────────────────────────
#if cv.projects.len() > 0 {
  section("Projects")
  for proj in cv.projects {
    block(breakable: false)[
      *#proj.name*
      #if proj.at("url", default: "") != "" {
        text(size: 8.5pt, fill: rgb("#555555"))[ — #link(proj.url)[#proj.url]]
      }
      #linebreak()
      #text[#proj.description]
      #if proj.technologies.len() > 0 {
        block(inset: (left: 12pt))[
          #text(size: 8.5pt)[Technologies: #proj.technologies.join(", ")]
        ]
      }
    ]
    v(6pt)
  }
}

// ── Hackathons & Achievements ───────────────────────────
#if cv.at("hackathons", default: ()).len() > 0 {
  section(cv.at("hackathonsSectionTitle", default: "Hackathons & Achievements"))
  for item in cv.hackathons {
    block(breakable: false)[
      *#item.title*
      #if item.at("date", default: "") != "" {
        h(1fr)
        text(size: 8.5pt, fill: rgb("#555555"))[#item.date]
      }
      #linebreak()
      #text[#item.description]
      #if item.at("url", default: "") != "" {
        linebreak()
        text(size: 8.5pt, fill: rgb("#555555"))[#link(item.url)[#item.url]]
      }
    ]
    v(6pt)
  }
}

// ── Skills ──────────────────────────────────────────────
#if cv.skills.len() > 0 {
  block(breakable: false)[
    #v(10pt)
    #text(size: 11pt, weight: "bold", tracking: 0.3pt)[#upper("Skills")]
    #v(2pt)
    #line(length: 100%, stroke: 0.75pt + rgb("#333333"))
    #v(4pt)
    #for group in cv.skills {
      block(breakable: false)[
        #text(weight: "bold")[#group.category:]
        #linebreak()
        #group.items.join(", ")
      ]
      v(4pt)
    }
  ]
}

// ── Certifications ──────────────────────────────────────
#if cv.certifications.len() > 0 {
  block(breakable: false)[
    #v(10pt)
    #text(size: 11pt, weight: "bold", tracking: 0.3pt)[#upper("Certifications")]
    #v(2pt)
    #line(length: 100%, stroke: 0.75pt + rgb("#333333"))
    #v(4pt)
    #for cert in cv.certifications {
      [- #cert #linebreak()]
    }
  ]
}

// ── Languages ───────────────────────────────────────────
#if cv.languages.len() > 0 {
  block(breakable: false)[
    #v(10pt)
    #text(size: 11pt, weight: "bold", tracking: 0.3pt)[#upper("Languages")]
    #v(2pt)
    #line(length: 100%, stroke: 0.75pt + rgb("#333333"))
    #v(4pt)
    #cv.languages.join("  |  ")
  ]
}

#let cv = json.decode(sys.inputs.at("data"))

#set page(margin: (x: 1.2cm, y: 1.2cm))
#set text(font: "Liberation Sans", size: 9.5pt, fill: rgb("#222222"))
#set par(leading: 0.6em)
#set document(title: cv.contact.name + " — CV", author: cv.contact.name)

// ── Header ──────────────────────────────────────────────
#align(center)[
  #text(size: 22pt, weight: "bold")[#cv.contact.name]
  #if cv.contact.at("title", default: "") != "" [
    #v(2pt)
    #text(size: 10pt, fill: rgb("#444444"))[#cv.contact.title]
  ]
  #v(4pt)
  #text(size: 9pt, fill: rgb("#333333"))[
    #cv.contact.email
    #h(8pt) | #h(8pt)
    #cv.contact.phone
    #h(8pt) | #h(8pt)
    #cv.contact.location
    #if cv.contact.at("linkedin", default: "") != "" [
      #h(8pt) | #h(8pt) #link(cv.contact.linkedin)[#cv.contact.linkedin]
    ]
    #if cv.contact.at("github", default: "") != "" [
      #h(8pt) | #h(8pt) #link(cv.contact.github)[#cv.contact.github]
    ]
    #if cv.contact.at("website", default: "") != "" [
      #h(8pt) | #h(8pt) #link(cv.contact.website)[#cv.contact.website]
    ]
  ]
]

#v(6pt)
#line(length: 100%, stroke: 1.5pt + rgb("#333333"))

// ── Helper: section heading ─────────────────────────────
#let section(title) = {
  v(10pt)
  text(size: 12pt, weight: "bold")[#title]
  v(2pt)
  line(length: 100%, stroke: 0.5pt + rgb("#cccccc"))
  v(4pt)
}

// ── Summary ─────────────────────────────────────────────
#if cv.summary != "" {
  section("Summary")
  text[#cv.summary]
}

// ── Experience ──────────────────────────────────────────
#if cv.experience.len() > 0 {
  section("Experience")
  for job in cv.experience {
    block(breakable: false)[
      #text(weight: "bold")[#job.title at #job.company] #h(1fr) #text(size: 8.5pt, fill: rgb("#555555"))[#job.startDate -- #job.endDate]
      #if job.location != "" {
        linebreak()
        text(size: 8.5pt, fill: rgb("#444444"))[#job.location]
      }
      #v(2pt)
      #for bullet in job.bullets {
        block(inset: (left: 12pt))[- #bullet]
      }
    ]
    v(6pt)
  }
}

// ── Education ───────────────────────────────────────────
#if cv.education.len() > 0 {
  section("Education")
  for edu in cv.education {
    block(breakable: false)[
      #text(weight: "bold")[#edu.degree in #edu.field] #h(1fr) #text(size: 8.5pt, fill: rgb("#555555"))[#edu.startDate -- #edu.endDate]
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

// ── Skills ──────────────────────────────────────────────
#if cv.skills.len() > 0 {
  block(breakable: false)[
    #v(10pt)
    #text(size: 12pt, weight: "bold")[Skills]
    #v(2pt)
    #line(length: 100%, stroke: 0.5pt + rgb("#cccccc"))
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

// ── Projects ────────────────────────────────────────────
#if cv.projects.len() > 0 {
  section("Projects")
  for proj in cv.projects {
    block(breakable: false)[
      #text(weight: "bold")[#proj.name]
      #if proj.at("url", default: "") != "" {
        text(size: 8.5pt, fill: rgb("#555555"))[ — #link(proj.url)[#proj.url]]
      }
      #linebreak()
      #text[#proj.description]
      #if proj.technologies.len() > 0 {
        block(inset: (left: 12pt))[
          #text(size: 8.5pt)[Tech: #proj.technologies.join(", ")]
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
      #text(weight: "bold")[#item.title]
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

// ── Certifications ──────────────────────────────────────
#if cv.certifications.len() > 0 {
  block(breakable: false)[
    #v(10pt)
    #text(size: 12pt, weight: "bold")[Certifications]
    #v(2pt)
    #line(length: 100%, stroke: 0.5pt + rgb("#cccccc"))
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
    #text(size: 12pt, weight: "bold")[Languages]
    #v(2pt)
    #line(length: 100%, stroke: 0.5pt + rgb("#cccccc"))
    #v(4pt)
    #cv.languages.join("  |  ")
  ]
}

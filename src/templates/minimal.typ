#let cv = json.decode(sys.inputs.at("data"))

#set page(margin: (x: 1.4cm, y: 1.2cm))
#set text(font: "Liberation Sans", size: 9pt, fill: rgb("#222222"))
#set par(leading: 0.55em)
#set document(title: cv.contact.name + " — CV", author: cv.contact.name)

// ── Header ──────────────────────────────────────────────
#text(size: 18pt, weight: "bold")[#cv.contact.name]
#if cv.contact.at("title", default: "") != "" [
  #linebreak()
  #text(size: 9.5pt, fill: rgb("#444444"))[#cv.contact.title]
]
#v(2pt)
#text(size: 8.5pt, fill: rgb("#333333"))[
  #cv.contact.email
  #h(6pt) | #h(6pt)
  #cv.contact.phone
  #h(6pt) | #h(6pt)
  #cv.contact.location
  #if cv.contact.at("linkedin", default: "") != "" [
    #h(6pt) | #h(6pt) #link(cv.contact.linkedin)[#cv.contact.linkedin]
  ]
  #if cv.contact.at("github", default: "") != "" [
    #h(6pt) | #h(6pt) #link(cv.contact.github)[#cv.contact.github]
  ]
  #if cv.contact.at("website", default: "") != "" [
    #h(6pt) | #h(6pt) #link(cv.contact.website)[#cv.contact.website]
  ]
]
#v(4pt)
#line(length: 100%, stroke: 0.75pt + black)

// ── Helper: section heading ─────────────────────────────
#let section(title) = {
  v(8pt)
  text(size: 10pt, weight: "bold", tracking: 0.5pt)[#upper(title)]
  v(1pt)
  line(length: 100%, stroke: 0.5pt + rgb("#cccccc"))
  v(3pt)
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
      #text(weight: "bold")[#job.title] #h(1fr) #text(size: 8pt, fill: rgb("#555555"))[#job.startDate -- #job.endDate]
      \
      #{
        let loc = if job.location != "" { " - " + job.location } else { "" }
        text(size: 8.5pt, fill: rgb("#333333"))[#job.company#loc]
      }
      #v(2pt)
      #for bullet in job.bullets {
        block(inset: (left: 10pt))[- #bullet]
      }
    ]
    v(5pt)
  }
}

// ── Education ───────────────────────────────────────────
#if cv.education.len() > 0 {
  section("Education")
  for edu in cv.education {
    block(breakable: false)[
      #text(weight: "bold")[#edu.degree in #edu.field] #h(1fr) #text(size: 8pt, fill: rgb("#555555"))[#edu.startDate -- #edu.endDate]
      #linebreak()
      #text(size: 8.5pt)[#edu.institution]
      #if edu.at("gpa", default: "") != "" {
        text(size: 8pt)[ — GPA: #edu.gpa]
      }
      #if edu.at("notes", default: "") != "" {
        block(inset: (left: 10pt))[#text(size: 8pt)[#edu.notes]]
      }
    ]
    v(5pt)
  }
}

// ── Skills ──────────────────────────────────────────────
#if cv.skills.len() > 0 {
  block(breakable: false)[
    #v(8pt)
    #text(size: 10pt, weight: "bold", tracking: 0.5pt)[#upper("Skills")]
    #v(1pt)
    #line(length: 100%, stroke: 0.5pt + rgb("#cccccc"))
    #v(3pt)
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
        text(size: 8pt, fill: rgb("#555555"))[ — #link(proj.url)[#proj.url]]
      }
      #linebreak()
      #text[#proj.description]
      #if proj.technologies.len() > 0 {
        text(size: 8pt, fill: rgb("#333333"))[ (#proj.technologies.join(", "))]
      }
    ]
    v(5pt)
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
        text(size: 8pt, fill: rgb("#555555"))[#item.date]
      }
      #linebreak()
      #text[#item.description]
      #if item.at("url", default: "") != "" {
        linebreak()
        text(size: 8pt, fill: rgb("#555555"))[#link(item.url)[#item.url]]
      }
    ]
    v(5pt)
  }
}

// ── Certifications ──────────────────────────────────────
#if cv.certifications.len() > 0 {
  block(breakable: false)[
    #v(8pt)
    #text(size: 10pt, weight: "bold", tracking: 0.5pt)[#upper("Certifications")]
    #v(1pt)
    #line(length: 100%, stroke: 0.5pt + rgb("#cccccc"))
    #v(3pt)
    #for cert in cv.certifications {
      [- #cert #linebreak()]
    }
  ]
}

// ── Languages ───────────────────────────────────────────
#if cv.languages.len() > 0 {
  block(breakable: false)[
    #v(8pt)
    #text(size: 10pt, weight: "bold", tracking: 0.5pt)[#upper("Languages")]
    #v(1pt)
    #line(length: 100%, stroke: 0.5pt + rgb("#cccccc"))
    #v(3pt)
    #cv.languages.join("  |  ")
  ]
}

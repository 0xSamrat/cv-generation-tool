#let cv = json.decode(sys.inputs.at("data"))

#set page(margin: (x: 1.6cm, y: 1.4cm))
#set text(font: "Liberation Serif", size: 9.5pt, fill: rgb("#000000"))
#set par(leading: 0.65em, justify: false)
#set document(title: cv.contact.name + " — Resume", author: cv.contact.name)

// ── Header ──────────────────────────────────────────────
#align(center)[
  #text(size: 20pt, weight: "bold", fill: rgb("#000000"))[#cv.contact.name]
  #if cv.contact.at("title", default: "") != "" [
    #v(2pt)
    #text(size: 10pt, fill: rgb("#333333"))[#cv.contact.title]
  ]
  #v(4pt)
  #line(length: 40%, stroke: 1pt + rgb("#333333"))
  #v(4pt)
  // Contact line 1: Email | Phone | Location
  #text(size: 8.5pt, fill: rgb("#000000"))[
    #link("mailto:" + cv.contact.email)[#cv.contact.email]
    #h(6pt) | #h(6pt)
    #link("tel:" + cv.contact.phone)[#cv.contact.phone]
    #h(6pt) | #h(6pt)
    #cv.contact.location
  ]
  // Contact line 2: Links
  #{
    let links = ()
    if cv.contact.at("linkedin", default: "") != "" {
      links.push(link(cv.contact.linkedin)[#cv.contact.linkedin])
    }
    if cv.contact.at("github", default: "") != "" {
      links.push(link(cv.contact.github)[#cv.contact.github])
    }
    if cv.contact.at("website", default: "") != "" {
      links.push(link(cv.contact.website)[#cv.contact.website])
    }
    if links.len() > 0 {
      v(2pt)
      text(size: 8.5pt, fill: rgb("#000000"))[#links.join([#h(6pt) | #h(6pt)])]
    }
  }
]
#v(8pt)

// ── Helper: section heading ─────────────────────────────
#let section(title) = {
  v(10pt)
  text(size: 11pt, weight: "bold", tracking: 0.3pt, fill: rgb("#000000"))[#upper(title)]
  v(2pt)
  line(length: 100%, stroke: 0.75pt + rgb("#333333"))
  v(4pt)
}

// ── Professional Summary ────────────────────────────────
#if cv.summary != "" {
  section("Professional Summary")
  text[#cv.summary]
}

// ── Education (first for academic) ──────────────────────
#if cv.education.len() > 0 {
  section("Education")
  for edu in cv.education {
    block(breakable: false)[
      #text(weight: "bold")[#edu.degree in #edu.field] #h(1fr) #text(size: 8.5pt)[#edu.startDate – #edu.endDate]
      #linebreak()
      #text[#edu.institution]
      #if edu.at("gpa", default: "") != "" {
        text(size: 8.5pt)[ | GPA: #edu.gpa]
      }
      #if edu.at("notes", default: "") != "" {
        linebreak()
        text(size: 8.5pt)[#edu.notes]
      }
    ]
    v(6pt)
  }
}

// ── Work Experience ─────────────────────────────────────
#if cv.experience.len() > 0 {
  section("Work Experience")
  for job in cv.experience {
    block(breakable: false)[
      #text(weight: "bold")[#job.title] #text[ | #job.company] #h(1fr) #text(size: 8.5pt)[#job.startDate – #job.endDate]
      #if job.location != "" {
        linebreak()
        text(size: 8.5pt)[#job.location]
      }
      #v(2pt)
      #for bullet in job.bullets {
        block(inset: (left: 12pt))[• #bullet]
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
      #text(weight: "bold")[#proj.name]
      #if proj.technologies.len() > 0 {
        text(size: 8.5pt)[ | #proj.technologies.join(", ")]
      }
      #if proj.at("url", default: "") != "" {
        h(1fr)
        text(size: 8.5pt)[#link(proj.url)[#proj.url]]
      }
      #linebreak()
      #text[#proj.description]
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
        text(size: 8.5pt)[#item.date]
      }
      #linebreak()
      #text[#item.description]
      #if item.at("url", default: "") != "" {
        linebreak()
        text(size: 8.5pt)[#link(item.url)[#item.url]]
      }
    ]
    v(6pt)
  }
}

// ── Technical Skills ────────────────────────────────────
#if cv.skills.len() > 0 {
  section("Technical Skills")
  block(breakable: false)[
    #for group in cv.skills {
      text(weight: "bold")[#group.category: ]
      text[#group.items.join(", ")]
      linebreak()
    }
  ]
}

// ── Certifications ──────────────────────────────────────
#if cv.certifications.len() > 0 {
  section("Certifications")
  block(breakable: false)[
    #for cert in cv.certifications {
      [• #cert #linebreak()]
    }
  ]
}

// ── Languages ───────────────────────────────────────────
#if cv.languages.len() > 0 {
  section("Languages")
  block(breakable: false)[
    #cv.languages.join(" | ")
  ]
}

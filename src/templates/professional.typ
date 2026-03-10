#let cv = json.decode(sys.inputs.at("data"))

#set page(margin: (x: 1.8cm, y: 1.4cm))
#set text(font: "Liberation Sans", size: 10pt, fill: rgb("#222222"))
#set par(leading: 0.65em, justify: true)
#set document(title: cv.contact.name + " — CV", author: cv.contact.name)

// ── Accent colour (blue matching the uploaded CV) ────
#let accent = rgb("#3b82f6")

// ── Header (centered) ──────────────────────────────────
#align(center)[
  #text(size: 24pt, weight: "bold")[#upper(cv.contact.name)]
  #v(6pt)
  #text(size: 9pt, fill: rgb("#555555"))[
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
]
#v(4pt)
#line(length: 100%, stroke: 2pt + accent)
#v(2pt)

// ── Helper: left-aligned blue section heading with thin line ──
#let section(title) = {
  v(10pt)
  text(size: 14pt, weight: "bold", fill: accent)[#title]
  v(3pt)
  line(length: 100%, stroke: 0.75pt + rgb("#dddddd"))
  v(6pt)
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
      #text(weight: "bold")[#job.title] at #text[#job.company] #h(1fr) #text(size: 9pt, fill: rgb("#555555"))[#job.startDate – #job.endDate]
      \
      #text(size: 9pt, fill: rgb("#555555"))[#job.location]
      #v(4pt)
      #for bullet in job.bullets {
        block(inset: (left: 14pt))[• #bullet]
      }
    ]
    v(8pt)
  }
}

// ── Education ───────────────────────────────────────────
#if cv.education.len() > 0 {
  section("Education")
  for edu in cv.education {
    block(breakable: false)[
      #text(weight: "bold")[#edu.degree in #edu.field] #h(1fr) #text(size: 9pt, fill: rgb("#555555"))[#edu.startDate – #edu.endDate]
      \
      #text(size: 9.5pt)[#edu.institution]
      #if edu.at("gpa", default: "") != "" {
        linebreak()
        text(size: 9pt)[GPA: #edu.gpa]
      }
      #if edu.at("notes", default: "") != "" {
        linebreak()
        text(size: 9pt)[#edu.notes]
      }
    ]
    v(6pt)
  }
}

// ── Skills ──────────────────────────────────────────────
#if cv.skills.len() > 0 {
  section("Skills")
  block(breakable: false)[
    #{
      let all-items = ()
      for group in cv.skills {
        for item in group.items {
          all-items.push(item)
        }
      }
      all-items.join("  •  ")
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
        text(size: 9pt, fill: rgb("#555555"))[ — #link(proj.url)[#proj.url]]
      }
      #linebreak()
      #text[#proj.description]
      #if proj.technologies.len() > 0 {
        text(size: 9pt, fill: rgb("#555555"))[ (#proj.technologies.join(", "))]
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
        text(size: 9pt, fill: rgb("#555555"))[#item.date]
      }
      #linebreak()
      #text[#item.description]
      #if item.at("url", default: "") != "" {
        linebreak()
        text(size: 9pt, fill: rgb("#555555"))[#link(item.url)[#item.url]]
      }
    ]
    v(6pt)
  }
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
    #cv.languages.join("  •  ")
  ]
}

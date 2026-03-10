#let cv = json.decode(sys.inputs.at("data"))

#set page(margin: (x: 1.4cm, y: 1.2cm))
#set text(font: "Noto Sans", size: 9pt, fill: rgb("#222222"))
#set par(leading: 0.55em)

// ── Header ──────────────────────────────────────────────
#text(size: 18pt, weight: "bold")[#cv.contact.name]
#v(2pt)
#text(size: 8.5pt, fill: rgb("#555555"))[
  #cv.contact.email
  #h(6pt) | #h(6pt)
  #cv.contact.phone
  #h(6pt) | #h(6pt)
  #cv.contact.location
  #if cv.contact.at("linkedin", default: "") != "" [
    #h(6pt) | #h(6pt) #cv.contact.linkedin
  ]
  #if cv.contact.at("github", default: "") != "" [
    #h(6pt) | #h(6pt) #cv.contact.github
  ]
  #if cv.contact.at("website", default: "") != "" [
    #h(6pt) | #h(6pt) #cv.contact.website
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
    grid(
      columns: (1fr, auto),
      text(weight: "bold")[#job.title],
      text(size: 8pt, fill: rgb("#777777"))[#job.startDate -- #job.endDate],
    )
    text(size: 8.5pt, fill: rgb("#555555"))[#job.company #if job.location != "" [, #job.location]]
    v(2pt)
    for bullet in job.bullets {
      block(inset: (left: 10pt))[• #bullet]
    }
    v(5pt)
  }
}

// ── Education ───────────────────────────────────────────
#if cv.education.len() > 0 {
  section("Education")
  for edu in cv.education {
    grid(
      columns: (1fr, auto),
      text(weight: "bold")[#edu.degree in #edu.field],
      text(size: 8pt, fill: rgb("#777777"))[#edu.startDate -- #edu.endDate],
    )
    text(size: 8.5pt)[#edu.institution]
    if edu.at("gpa", default: "") != "" {
      text(size: 8pt)[ — GPA: #edu.gpa]
    }
    if edu.at("notes", default: "") != "" {
      block(inset: (left: 10pt))[#text(size: 8pt)[#edu.notes]]
    }
    v(5pt)
  }
}

// ── Skills ──────────────────────────────────────────────
#if cv.skills.len() > 0 {
  section("Skills")
  cv.skills.join("  |  ")
}

// ── Projects ────────────────────────────────────────────
#if cv.projects.len() > 0 {
  section("Projects")
  for proj in cv.projects {
    text(weight: "bold")[#proj.name]
    if proj.at("url", default: "") != "" {
      text(size: 8pt, fill: rgb("#777777"))[ — #proj.url]
    }
    linebreak()
    text[#proj.description]
    if proj.technologies.len() > 0 {
      text(size: 8pt, fill: rgb("#555555"))[ (#proj.technologies.join(", "))]
    }
    v(5pt)
  }
}

// ── Certifications ──────────────────────────────────────
#if cv.certifications.len() > 0 {
  section("Certifications")
  for cert in cv.certifications {
    [• #cert #linebreak()]
  }
}

// ── Languages ───────────────────────────────────────────
#if cv.languages.len() > 0 {
  section("Languages")
  cv.languages.join("  |  ")
}

#let cv = json.decode(sys.inputs.at("data"))
#let accent = sys.inputs.at("accent", default: "#2563eb")
#let accent-color = rgb(accent)

#set page(margin: (x: 1.2cm, y: 1.2cm))
#set text(font: "Noto Sans", size: 9.5pt, fill: rgb("#333333"))
#set par(leading: 0.6em)

// ── Header ──────────────────────────────────────────────
#align(center)[
  #text(size: 22pt, weight: "bold", fill: accent-color)[#cv.contact.name]
  #v(4pt)
  #text(size: 9pt, fill: rgb("#666666"))[
    #cv.contact.email
    #h(8pt) | #h(8pt)
    #cv.contact.phone
    #h(8pt) | #h(8pt)
    #cv.contact.location
    #if cv.contact.at("linkedin", default: "") != "" [
      #h(8pt) | #h(8pt) #cv.contact.linkedin
    ]
    #if cv.contact.at("github", default: "") != "" [
      #h(8pt) | #h(8pt) #cv.contact.github
    ]
    #if cv.contact.at("website", default: "") != "" [
      #h(8pt) | #h(8pt) #cv.contact.website
    ]
  ]
]

#v(6pt)
#line(length: 100%, stroke: 1.5pt + accent-color)

// ── Helper: section heading ─────────────────────────────
#let section(title) = {
  v(10pt)
  text(size: 12pt, weight: "bold", fill: accent-color)[#title]
  v(2pt)
  line(length: 100%, stroke: 0.5pt + rgb("#dddddd"))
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
    grid(
      columns: (1fr, auto),
      text(weight: "bold")[#job.title #text(fill: rgb("#666666"))[ at #job.company]],
      text(size: 8.5pt, fill: rgb("#888888"))[#job.startDate -- #job.endDate],
    )
    if job.location != "" {
      text(size: 8.5pt, fill: rgb("#888888"))[#job.location]
    }
    v(2pt)
    for bullet in job.bullets {
      block(inset: (left: 12pt))[• #bullet]
    }
    v(6pt)
  }
}

// ── Education ───────────────────────────────────────────
#if cv.education.len() > 0 {
  section("Education")
  for edu in cv.education {
    grid(
      columns: (1fr, auto),
      text(weight: "bold")[#edu.degree in #edu.field],
      text(size: 8.5pt, fill: rgb("#888888"))[#edu.startDate -- #edu.endDate],
    )
    text[#edu.institution]
    if edu.at("gpa", default: "") != "" {
      text(size: 8.5pt)[ — GPA: #edu.gpa]
    }
    if edu.at("notes", default: "") != "" {
      block(inset: (left: 12pt))[#text(size: 8.5pt)[#edu.notes]]
    }
    v(6pt)
  }
}

// ── Skills ──────────────────────────────────────────────
#if cv.skills.len() > 0 {
  section("Skills")
  cv.skills.join("  •  ")
}

// ── Projects ────────────────────────────────────────────
#if cv.projects.len() > 0 {
  section("Projects")
  for proj in cv.projects {
    text(weight: "bold")[#proj.name]
    if proj.at("url", default: "") != "" {
      text(size: 8.5pt, fill: rgb("#888888"))[ — #proj.url]
    }
    linebreak()
    text[#proj.description]
    if proj.technologies.len() > 0 {
      block(inset: (left: 12pt))[
        #text(size: 8.5pt, fill: rgb("#666666"))[Tech: #proj.technologies.join(", ")]
      ]
    }
    v(6pt)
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
  cv.languages.join("  •  ")
}

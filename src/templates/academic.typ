#let cv = json.decode(sys.inputs.at("data"))
#let accent = sys.inputs.at("accent", default: "#1e3a5f")
#let accent-color = rgb(accent)

#set page(margin: (x: 1.6cm, y: 1.4cm))
#set text(font: "Noto Serif", size: 9.5pt, fill: rgb("#222222"))
#set par(leading: 0.65em)

// ── Header ──────────────────────────────────────────────
#align(center)[
  #text(size: 20pt, weight: "bold")[#cv.contact.name]
  #v(4pt)
  #line(length: 40%, stroke: 1pt + accent-color)
  #v(4pt)
  #text(size: 8.5pt, fill: rgb("#555555"))[
    #cv.contact.email
    #h(6pt) · #h(6pt)
    #cv.contact.phone
    #h(6pt) · #h(6pt)
    #cv.contact.location
  ]
  #v(2pt)
  #text(size: 8.5pt, fill: rgb("#555555"))[
    #if cv.contact.at("linkedin", default: "") != "" [#cv.contact.linkedin]
    #if cv.contact.at("github", default: "") != "" [
      #h(6pt) · #h(6pt) #cv.contact.github
    ]
    #if cv.contact.at("website", default: "") != "" [
      #h(6pt) · #h(6pt) #cv.contact.website
    ]
  ]
]
#v(8pt)

// ── Helper: section heading ─────────────────────────────
#let section(title) = {
  v(10pt)
  text(size: 11pt, weight: "bold", fill: accent-color, tracking: 0.3pt)[#smallcaps(title)]
  v(2pt)
  line(length: 100%, stroke: 0.75pt + accent-color)
  v(4pt)
}

// ── Summary ─────────────────────────────────────────────
#if cv.summary != "" {
  section("Summary")
  emph[#cv.summary]
}

// ── Education (first for academic) ──────────────────────
#if cv.education.len() > 0 {
  section("Education")
  for edu in cv.education {
    grid(
      columns: (1fr, auto),
      [*#edu.degree in #edu.field*],
      text(size: 8.5pt, style: "italic", fill: rgb("#777777"))[#edu.startDate -- #edu.endDate],
    )
    text[#edu.institution]
    if edu.at("gpa", default: "") != "" {
      text(size: 8.5pt)[ — GPA: #edu.gpa]
    }
    if edu.at("notes", default: "") != "" {
      block(inset: (left: 12pt))[#text(size: 8.5pt, style: "italic")[#edu.notes]]
    }
    v(6pt)
  }
}

// ── Experience ──────────────────────────────────────────
#if cv.experience.len() > 0 {
  section("Experience")
  for job in cv.experience {
    grid(
      columns: (1fr, auto),
      [*#job.title*, #job.company],
      text(size: 8.5pt, style: "italic", fill: rgb("#777777"))[#job.startDate -- #job.endDate],
    )
    if job.location != "" {
      text(size: 8.5pt, style: "italic", fill: rgb("#777777"))[#job.location]
    }
    v(2pt)
    for bullet in job.bullets {
      block(inset: (left: 12pt))[– #bullet]
    }
    v(6pt)
  }
}

// ── Projects ────────────────────────────────────────────
#if cv.projects.len() > 0 {
  section("Projects")
  for proj in cv.projects {
    [*#proj.name*]
    if proj.at("url", default: "") != "" {
      text(size: 8.5pt, style: "italic", fill: rgb("#777777"))[ — #proj.url]
    }
    linebreak()
    text[#proj.description]
    if proj.technologies.len() > 0 {
      block(inset: (left: 12pt))[
        #text(size: 8.5pt, style: "italic")[Technologies: #proj.technologies.join(", ")]
      ]
    }
    v(6pt)
  }
}

// ── Skills ──────────────────────────────────────────────
#if cv.skills.len() > 0 {
  section("Skills")
  cv.skills.join("  ·  ")
}

// ── Certifications ──────────────────────────────────────
#if cv.certifications.len() > 0 {
  section("Certifications")
  for cert in cv.certifications {
    [– #cert #linebreak()]
  }
}

// ── Languages ───────────────────────────────────────────
#if cv.languages.len() > 0 {
  section("Languages")
  cv.languages.join("  ·  ")
}

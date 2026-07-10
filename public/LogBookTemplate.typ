// LogBook Template - Politeknik Negeri Malang
// Usage: #show: logBook.with(activities: (...), student_name: "...", ...)

#let logBook(
  activities: (),
  student_name: "",
  student_nim: "",
  studyProgram: "",
  partnerName: "",
  ttd: none,
  fieldSupervisorName: "",
  supervisorTtd: "",
  supervisorLecturerName: "",
  doc,
) = {
  set page(
    margin: (top: 1.8cm, bottom: 2cm, left: 2cm, right: 2cm)
  )
  set text(
    size: 12pt,
    font: "Times New Roman",
    hyphenate: false
  )

  // Header function (appears on every page)
  let header-block = {
    grid(
      columns: (3cm, 1fr),
      gutter: 12pt,
      [
        #image(
          "logo-polinema.png",
          height: 3cm
        )
      ],
      [
        #align(center + horizon)[
          #text(size: 14pt)[
            KEMENTERIAN PENDIDIKAN TINGGI, SAINS,\
            DAN TEKNOLOGI\
          ]
          POLITEKNIK NEGERI MALANG\
          *JURUSAN TEKNOLOGI INFORMASI*\
          #text(size: 9pt)[
            Jalan Soekarno Hatta Nomor 9 Jatimulyo, Lowokwaru, Malang 65141\
            Telepon (0341) 404424, 404425, Faksimile (0341) 404420\
            Laman www.polinema.ac.id\
          ]
        ]
      ],
    )
    line(length: 100%, stroke: 2.25pt)
    v(1em)
  }

  // Student info table (appears on first page)
  let info-table = {
    set text(size: 11pt)
    box(inset: 0pt, outset: 0pt)[
      #table(
        columns: (1fr, 1fr),
        rows: 0.63cm,
        inset: (x: 0pt),
        stroke: gray + 0.75pt,
        [*Nama*], [*: #student_name*],
        [*NIM*], [*: #student_nim*],
        [*Program Studi*], [*: #studyProgram*],
        [*Nama Mitra*], [*: #partnerName*],
      )
    ]
    v(0.5em)
  }

  // Activity table for a single week
  let week-table(week-activities) = {
    set text(font: "Calibri", size: 11pt)
    box(inset: 0pt, outset: 0pt)[
      #table(
        align: center + horizon,
        inset: 2.5pt,
        stroke: 0.5pt,
        columns: (1fr, 2.75cm, 2.5cm, 7.75cm),
        rows: (auto, 1.6cm),
        table.header(
          table.cell(fill: gray)[*Hari, Tanggal*],
          table.cell(fill: gray)[*Jam Masuk*],
          table.cell(fill: gray)[*Jam Pulang*],
          table.cell(fill: gray)[*Kegiatan*],
        ),
        ..week-activities.map((item) => (
          [#if item.hariTanggal == none [] else {item.hariTanggal}],
          [#if item.clockIn == none [] else {item.clockIn}],
          [#if item.clockOut == none [] else {item.clockOut}],
          table.cell(align: left + horizon)[#if item.activity == none [] else {item.activity}],
        )).flatten(),
      )
    ]
  }

  // Signing field for each week
  let signing-field = {
    v(1.5em)
    box(height: 6em)[
      #box(width: 3fr)[]
      #box(width: 2fr)[]
      #box(width: 4fr)[
        Mahasiswa,
        #if (ttd == none) {
          v(5em)
        } else {
          ttd
        }
        #student_name
      ]
    ]
    v(1em)
    box(height: 1em)[
      #box(width: 3fr)[]
      #box(width: 2fr)[
        #align(left)[
          Mengetahui,
        ]
      ]
      #box(width: 4fr)[]
    ]
    box(height: 6em)[
      #box(width: 3fr)[
        Pembimbing Lapangan,
        #v(5em)
        #fieldSupervisorName
      ]
      #box(width: 2fr)[]
      #box(width: 4fr)[
        Dosen Pembimbing,
        #v(5em)
        #supervisorLecturerName
      ]
    ]
  }

  // Split activities into weeks (Monday-Sunday)
  let weeks = ()
  let current-week = ()
  for (i, item) in activities.enumerate() {
    let day-of-week = item.dayOfWeek

    // Start new week on Monday or if this is the first item
    if day-of-week == 1 or i == 0 {
      if current-week.len() > 0 {
        weeks.push(current-week)
      }
      current-week = ()
    }

    current-week.push(item)
  }
  // Push the last week
  if current-week.len() > 0 {
    weeks.push(current-week)
  }

  // First page: header + info table + first week
  header-block
  info-table
  if weeks.len() > 0 {
    week-table(weeks.first())
    signing-field
  }

  // Remaining weeks: each starts on new page with header
  for week-activities in weeks.slice(1) {
    pagebreak()
    header-block
    week-table(week-activities)
    signing-field
  }
}

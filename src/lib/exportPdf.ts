import { createServerFn } from '@tanstack/react-start'
import { readFile, writeFile, unlink } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomBytes } from 'node:crypto'

const execFileAsync = promisify(execFile)

interface Activity {
  act_id: string
  act_date: string
  act_user: string
  act_role: string
  act_project: string
  act_task: string
  act_detail: string
  is_overtime: boolean
  overtime_note: string | null
}

export interface LogbookFormData {
  nama: string
  nim: string
  dosenPembimbing: string
  programStudi: string
  pembimbingLapangan: string
}

const ID_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const ID_MONTHS = [
  '', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

interface ActivityRow {
  hariTanggal: string
  day: number
  month: number
  year: number
  dayOfWeek: number
  clockIn: string
  clockOut: string
  kegiatan: string
}

function buildActivityRows(
  activityMap: Record<string, Activity[]>,
  year: number,
  month: number,
  selectedWeeks: string = 'all',
): ActivityRow[] {
  const rows: ActivityRow[] = []
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  // First, calculate week boundaries (Monday-Sunday)
  const weekBoundaries: { start: number; end: number; index: number }[] = []
  let weekStart = 1
  let weekIndex = 0

  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d)
    const dayOfWeek = date.getDay()

    if (dayOfWeek === 0 || d === daysInMonth) { // Sunday or last day
      weekBoundaries.push({ start: weekStart, end: d, index: weekIndex })
      weekStart = d + 1
      weekIndex++
    }
  }

  // Parse selected weeks
  const selectedWeekIndices = selectedWeeks === 'all'
    ? weekBoundaries.map(w => w.index)
    : selectedWeeks.split(',').map(w => parseInt(w.trim(), 10) - 1).filter(w => w >= 0)

  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d)
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const activities = activityMap[dateStr] || []
    const dayOfWeek = date.getDay()
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6

    // Find which week this day belongs to
    const weekBoundary = weekBoundaries.find(w => d >= w.start && d <= w.end)
    const weekIndex = weekBoundary?.index ?? 0

    // Skip if this week is not selected
    if (!selectedWeekIndices.includes(weekIndex)) {
      continue
    }

    // Skip Saturday & Sunday if no activities
    if (isWeekend && activities.length === 0) {
      continue
    }

    const dayName = ID_DAYS[dayOfWeek]

    if (activities.length === 0) {
      rows.push({
        hariTanggal: `${dayName}, ${d} ${ID_MONTHS[month + 1]} ${year}`,
        day: d,
        month: month + 1,
        year: year,
        dayOfWeek: dayOfWeek,
        clockIn: '-',
        clockOut: '-',
        kegiatan: '-',
      })
    } else {
      const kegiatanList = activities.map(a => {
        const detail = (a.act_detail || '-').replace(/\n/g, '; ')
        return `(${a.act_project}) ${detail}`
      }).join(' | ')
      rows.push({
        hariTanggal: `${dayName}, ${d} ${ID_MONTHS[month + 1]} ${year}`,
        day: d,
        month: month + 1,
        year: year,
        dayOfWeek: dayOfWeek,
        clockIn: '08:00',
        clockOut: '17:00',
        kegiatan: kegiatanList,
      })
    }
  }

  return rows
}

function generateTypstContent(
  formData: LogbookFormData,
  activityRows: ActivityRow[],
  templatePath: string,
): string {
  const activityContent = activityRows.map(row => {
    const kegiatanEscaped = row.kegiatan.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    const clockInStr = row.clockIn === '-' ? 'none' : `"${row.clockIn}"`
    const clockOutStr = row.clockOut === '-' ? 'none' : `"${row.clockOut}"`
    return `    (
      hariTanggal: "${row.hariTanggal}",
      dayOfWeek: ${row.dayOfWeek},
      date: datetime(day: ${row.day}, month: ${row.month}, year: ${row.year}),
      clockIn: ${clockInStr},
      clockOut: ${clockOutStr},
      activity: "${kegiatanEscaped}"
    ),`
  }).join('\n')

  return `#import "${templatePath}": logBook
#show: logBook.with(
  activities: (
${activityContent}
  ),
  student_name: "${formData.nama.replace(/"/g, '\\"')}",
  student_nim: "${formData.nim.replace(/"/g, '\\"')}",
  studyProgram: "${formData.programStudi.replace(/"/g, '\\"')}",
  partnerName: "PT. Intelix Global Crossing",
  ttd: none,
  fieldSupervisorName: "${formData.pembimbingLapangan.replace(/"/g, '\\"')}",
  supervisorTtd: "",
  supervisorLecturerName: "${formData.dosenPembimbing.replace(/"/g, '\\"')}",
)
`
}

export const generateLogbookPdf = createServerFn({ method: 'POST' })
  .validator((payload: unknown) => {
    if (!payload || typeof payload !== 'object') throw new Error('Invalid payload')
    const obj = payload as Record<string, unknown>
    if (!obj.formData || typeof obj.formData !== 'object') throw new Error('formData is required')
    if (!obj.activityMap || typeof obj.activityMap !== 'object') throw new Error('activityMap is required')
    if (typeof obj.year !== 'number') throw new Error('year is required')
    if (typeof obj.month !== 'number') throw new Error('month is required')

    const formData = obj.formData as Record<string, unknown>
    return {
      formData: {
        nama: String(formData.nama || ''),
        nim: String(formData.nim || ''),
        dosenPembimbing: String(formData.dosenPembimbing || ''),
        programStudi: String(formData.programStudi || ''),
        pembimbingLapangan: String(formData.pembimbingLapangan || ''),
      } as LogbookFormData,
      activityMap: obj.activityMap as Record<string, Activity[]>,
      year: obj.year,
      month: obj.month,
      selectedWeeks: typeof obj.selectedWeeks === 'string' ? obj.selectedWeeks : 'all',
    }
  })
  .handler(async ({ data }) => {
    const { formData, activityMap, year, month, selectedWeeks } = data

    // Build activity rows
    const activityRows = buildActivityRows(activityMap, year, month, selectedWeeks)

    // Create temp files
    const id = randomBytes(8).toString('hex')
    const tmpDir = tmpdir()
    const typstFile = join(tmpDir, `logbook-${id}.typ`)
    const pdfFile = join(tmpDir, `logbook-${id}.pdf`)
    const logoSrc = join(process.cwd(), 'public', 'logo-polinema.png')
    const templateSrc = join(process.cwd(), 'public', 'LogBookTemplate.typ')
    const logoDestName = `logo-polinema-${id}.png`
    const templateDestName = `LogBookTemplate-${id}.typ`

    try {
      // Copy logo to temp directory
      const logoData = await readFile(logoSrc)
      await writeFile(join(tmpDir, logoDestName), logoData)

      // Copy template to temp directory
      const templateData = await readFile(templateSrc, 'utf-8')
      // Update template to use the correct logo filename
      const updatedTemplate = templateData.replace(
        '"logo-polinema.png"',
        `"${logoDestName}"`
      )
      await writeFile(join(tmpDir, templateDestName), updatedTemplate, 'utf-8')

      // Generate Typst content with template import path
      const typstContent = generateTypstContent(formData, activityRows, templateDestName)
      await writeFile(typstFile, typstContent, 'utf-8')

      // Compile with typst
      await execFileAsync('/usr/local/bin/typst', ['compile', typstFile, pdfFile])

      // Read the PDF
      const pdfBuffer = await readFile(pdfFile)

      return {
        success: true,
        pdf: pdfBuffer.toString('base64'),
        filename: `logbook-${year}-${String(month + 1).padStart(2, '0')}.pdf`,
      }
    } catch (err) {
      console.error('[generateLogbookPdf] Error:', err)
      throw new Error(`Failed to generate PDF: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      // Cleanup temp files
      await unlink(typstFile).catch(() => {})
      await unlink(pdfFile).catch(() => {})
      await unlink(join(tmpDir, logoDestName)).catch(() => {})
      await unlink(join(tmpDir, templateDestName)).catch(() => {})
    }
  })

// Client-side wrapper for backward compatibility
export async function generateLogbookPdfClient(
  formData: LogbookFormData,
  activityMap: Record<string, Activity[]>,
  year: number,
  month: number,
  selectedWeeks?: string,
): Promise<void> {
  const result = await generateLogbookPdf({
    data: { formData, activityMap, year, month, selectedWeeks },
  })

  if (!result.success || !result.pdf) {
    throw new Error('Failed to generate PDF')
  }

  // Convert base64 to blob and download
  const binaryString = atob(result.pdf)
  const bytes = new Uint8Array(binaryString.length)
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i)
  }
  const blob = new Blob([bytes], { type: 'application/pdf' })

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = result.filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

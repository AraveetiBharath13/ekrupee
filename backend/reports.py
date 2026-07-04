"""PDF campaign report generation using reportlab.

Simple, printable, single-file PDF with:
- EkRupee wordmark header
- Campaign summary (title, patient, hospital, status)
- Fundraising numbers (raised, goal, progress, guardians)
- Donation ledger table (last 50 rows)
- Referral leaderboard (top 10)
- Footer with generated_at timestamp
"""
import io
from datetime import datetime, timezone

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

# Register a Unicode TTF so ₹ (U+20B9) and other characters render correctly.
# Helvetica (default PDF font) is a Type-1 font without the Rupee glyph.
_FONT_REG = "EkBody"
_FONT_BOLD = "EkBodyBold"
try:
    pdfmetrics.registerFont(TTFont(_FONT_REG, "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"))
    pdfmetrics.registerFont(TTFont(_FONT_BOLD, "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"))
except Exception:
    # Fallback: use Helvetica (₹ may render as tofu)
    _FONT_REG = "Helvetica"
    _FONT_BOLD = "Helvetica-Bold"

BRAND_GREEN = colors.HexColor("#02A95C")
BRAND_GREEN_DARK = colors.HexColor("#017F45")
BRAND_GREEN_SOFT = colors.HexColor("#E8F7EF")
INK_900 = colors.HexColor("#0B1220")
INK_500 = colors.HexColor("#374151")
INK_400 = colors.HexColor("#6B7280")
INK_100 = colors.HexColor("#F3F4F6")
SPARK = colors.HexColor("#F2C94C")


def _fmt_inr(amount: int) -> str:
    if amount is None:
        return "₹0"
    return f"₹{int(amount):,}"


def _fmt_dt(dt) -> str:
    if not dt:
        return "—"
    if isinstance(dt, str):
        try:
            dt = datetime.fromisoformat(dt.replace("Z", "+00:00"))
        except ValueError:
            return dt
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.strftime("%d %b %Y, %I:%M %p UTC")


def _header_footer(canvas_obj: canvas.Canvas, doc: BaseDocTemplate):
    """Draw the EkRupee wordmark + generated_at footer on every page."""
    canvas_obj.saveState()
    width, height = A4

    # Top brand bar
    canvas_obj.setFillColor(BRAND_GREEN)
    canvas_obj.rect(0, height - 18 * mm, width, 18 * mm, stroke=0, fill=1)

    # Wordmark
    canvas_obj.setFillColor(colors.white)
    canvas_obj.setFont(_FONT_BOLD, 16)
    canvas_obj.drawString(18 * mm, height - 12 * mm, "EkRupee")
    canvas_obj.setFont(_FONT_REG, 9)
    canvas_obj.drawString(46 * mm, height - 12 * mm, "One rupee. One tile. One movement.")

    # Report label right-aligned
    canvas_obj.setFont(_FONT_BOLD, 9)
    canvas_obj.drawRightString(width - 18 * mm, height - 12 * mm, "CAMPAIGN REPORT")

    # Footer line + timestamp + page number
    canvas_obj.setStrokeColor(INK_100)
    canvas_obj.setLineWidth(0.4)
    canvas_obj.line(18 * mm, 15 * mm, width - 18 * mm, 15 * mm)

    canvas_obj.setFillColor(INK_400)
    canvas_obj.setFont(_FONT_REG, 8)
    ts = datetime.now(timezone.utc).strftime("Generated %d %b %Y, %H:%M UTC")
    canvas_obj.drawString(18 * mm, 10 * mm, ts)
    canvas_obj.drawRightString(width - 18 * mm, 10 * mm, f"Page {doc.page}  ·  ekrupeeapp.in")

    canvas_obj.restoreState()


def build_campaign_report_pdf(
    campaign: dict,
    donations_list: list[dict],
    top_referrers: list[dict],
) -> bytes:
    """Return a PDF byte-string for the campaign report."""
    buf = io.BytesIO()

    doc = BaseDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=28 * mm,
        bottomMargin=20 * mm,
        title=f"EkRupee — {campaign.get('title', 'Campaign')} — Report",
        author="EkRupee",
    )
    frame = Frame(
        doc.leftMargin,
        doc.bottomMargin,
        doc.width,
        doc.height,
        id="body",
    )
    doc.addPageTemplates([PageTemplate(id="withHeader", frames=[frame], onPage=_header_footer)])

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "TitleStyle",
        parent=styles["Title"],
        fontName=_FONT_BOLD,
        fontSize=22,
        leading=26,
        textColor=INK_900,
        spaceAfter=4,
        alignment=TA_LEFT,
    )
    subtitle_style = ParagraphStyle(
        "SubtitleStyle",
        parent=styles["Normal"],
        fontName=_FONT_REG,
        fontSize=10,
        leading=14,
        textColor=INK_500,
    )
    section_style = ParagraphStyle(
        "SectionStyle",
        parent=styles["Heading2"],
        fontName=_FONT_BOLD,
        fontSize=12,
        leading=16,
        textColor=BRAND_GREEN_DARK,
        spaceBefore=10,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "BodyStyle",
        parent=styles["Normal"],
        fontName=_FONT_REG,
        fontSize=9.5,
        leading=13,
        textColor=INK_500,
    )
    story: list = []

    # Title + status pill
    story.append(Paragraph(campaign.get("title", "Untitled campaign"), title_style))
    subtitle = (
        f"Patient: <b>{campaign.get('patient_name', '—')}</b>, {campaign.get('patient_age', '—')} · "
        f"{campaign.get('patient_location', '—')}<br/>"
        f"Diagnosis: {campaign.get('diagnosis', '—')}<br/>"
        f"Hospital: {campaign.get('hospital', '—')}"
    )
    story.append(Paragraph(subtitle, subtitle_style))
    story.append(Spacer(1, 8))

    # Status + campaign meta
    status = campaign.get("status", "—")
    end_reason = campaign.get("end_reason")
    status_line = f"Status: <b>{status}</b>"
    if end_reason:
        status_line += f" &nbsp; · &nbsp; End reason: <b>{end_reason.replace('_', ' ')}</b>"
    story.append(Paragraph(status_line, body_style))
    story.append(Paragraph(
        f"Campaign ID: <font name='Courier'>{campaign.get('id', '—')}</font> &nbsp; · &nbsp; "
        f"Slug: <font name='Courier'>{campaign.get('slug', '—')}</font>",
        body_style,
    ))
    story.append(Paragraph(f"Created: {_fmt_dt(campaign.get('created_at'))}", body_style))
    if campaign.get("reviewed_at"):
        story.append(Paragraph(f"Reviewed: {_fmt_dt(campaign.get('reviewed_at'))}", body_style))
    if campaign.get("ended_at"):
        story.append(Paragraph(f"Ended: {_fmt_dt(campaign.get('ended_at'))}", body_style))
    story.append(Spacer(1, 12))

    # KPI table
    raised = int(campaign.get("raised_amount", 0) or 0)
    goal = int(campaign.get("goal_amount", 0) or 0)
    progress = round((raised / goal) * 100, 2) if goal else 0
    supporters = int(campaign.get("supporter_count", 0) or 0)
    total_tiles = int(campaign.get("total_tiles", 2500) or 2500)
    tiles_filled = supporters
    tiles_left = max(0, total_tiles - supporters)

    kpi_data = [
        ["Raised", "Goal", "Progress", "Guardians", "Tiles filled", "Tiles remaining"],
        [
            _fmt_inr(raised),
            _fmt_inr(goal),
            f"{progress:.2f}%",
            f"{supporters:,}",
            f"{tiles_filled:,} / {total_tiles:,}",
            f"{tiles_left:,}",
        ],
    ]
    kpi_table = Table(kpi_data, colWidths=[doc.width / 6] * 6)
    kpi_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BRAND_GREEN_SOFT),
        ("TEXTCOLOR", (0, 0), (-1, 0), BRAND_GREEN_DARK),
        ("FONTNAME", (0, 0), (-1, 0), _FONT_BOLD),
        ("FONTSIZE", (0, 0), (-1, 0), 8),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTNAME", (0, 1), (-1, 1), _FONT_BOLD),
        ("FONTSIZE", (0, 1), (-1, 1), 11),
        ("TEXTCOLOR", (0, 1), (-1, 1), INK_900),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("LINEBELOW", (0, 0), (-1, 0), 0.5, INK_100),
        ("BOX", (0, 0), (-1, -1), 0.5, INK_100),
    ]))
    story.append(kpi_table)
    story.append(Spacer(1, 14))

    # Financial summary
    story.append(Paragraph("FUNDRAISING FINANCIALS", section_style))
    verified_txn = sum(1 for d in donations_list if d.get("status") in {"verified", "captured", "finalized"})
    failed_txn = sum(1 for d in donations_list if d.get("status") == "failed")
    created_only = sum(1 for d in donations_list if d.get("status") == "created")

    fin_rows = [
        ["Metric", "Value"],
        ["Total donations attempted", f"{len(donations_list):,}"],
        ["Successful donations", f"{verified_txn:,}"],
        ["Failed donations", f"{failed_txn:,}"],
        ["Abandoned (created, not paid)", f"{created_only:,}"],
        ["Average successful donation",
         _fmt_inr(int(sum(d.get("amount", 0) for d in donations_list if d.get("status") in {"verified", "captured", "finalized"}) / verified_txn))
         if verified_txn else "—"],
    ]
    fin_table = Table(fin_rows, colWidths=[doc.width * 0.55, doc.width * 0.45])
    fin_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), INK_100),
        ("TEXTCOLOR", (0, 0), (-1, 0), INK_900),
        ("FONTNAME", (0, 0), (-1, 0), _FONT_BOLD),
        ("FONTSIZE", (0, 0), (-1, -1), 9.5),
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOX", (0, 0), (-1, -1), 0.5, INK_100),
        ("LINEBELOW", (0, 0), (-1, -2), 0.3, INK_100),
    ]))
    story.append(fin_table)
    story.append(Spacer(1, 14))

    # Referral leaderboard
    if top_referrers:
        story.append(Paragraph("TOP REFERRERS", section_style))
        rows = [["#", "Guardian", "Amount", "Brought in"]]
        for i, r in enumerate(top_referrers[:10], start=1):
            rows.append([str(i), r.get("name", "Anonymous")[:30], _fmt_inr(r.get("amount", 0)), f"{r.get('referrals', 0)}"])
        rt = Table(rows, colWidths=[10 * mm, doc.width - 60 * mm, 25 * mm, 25 * mm])
        rt.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), INK_100),
            ("TEXTCOLOR", (0, 0), (-1, 0), INK_900),
            ("FONTNAME", (0, 0), (-1, 0), _FONT_BOLD),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("ALIGN", (0, 0), (0, -1), "CENTER"),
            ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOX", (0, 0), (-1, -1), 0.4, INK_100),
        ]))
        story.append(rt)
        story.append(Spacer(1, 14))

    # Donation ledger (last 50)
    story.append(Paragraph("DONATION LEDGER (LATEST 50)", section_style))
    ledger_rows = [["#", "Date", "Guardian", "Amount", "Status", "Txn Ref"]]
    for i, d in enumerate(donations_list[:50], start=1):
        ledger_rows.append([
            str(i),
            _fmt_dt(d.get("created_at"))[:14],
            (d.get("donor_name") or "Anonymous")[:24],
            _fmt_inr(d.get("amount", 0)),
            (d.get("status") or "—"),
            d.get("txn_ref", "—")[:14],
        ])
    if len(ledger_rows) == 1:
        ledger_rows.append(["—", "—", "No donations yet", "—", "—", "—"])
    ledger_table = Table(
        ledger_rows,
        colWidths=[8 * mm, 30 * mm, 45 * mm, 20 * mm, 22 * mm, 30 * mm],
    )
    ledger_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), INK_100),
        ("TEXTCOLOR", (0, 0), (-1, 0), INK_900),
        ("FONTNAME", (0, 0), (-1, 0), _FONT_BOLD),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (0, 0), (0, -1), "CENTER"),
        ("ALIGN", (3, 0), (3, -1), "RIGHT"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOX", (0, 0), (-1, -1), 0.4, INK_100),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, INK_100]),
    ]))
    story.append(ledger_table)
    story.append(Spacer(1, 10))

    if campaign.get("review_notes"):
        story.append(Paragraph("REVIEW NOTES", section_style))
        story.append(Paragraph(campaign["review_notes"], body_style))

    doc.build(story)
    buf.seek(0)
    return buf.getvalue()

from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

NAVY = colors.HexColor("#07111F")
PANEL = colors.HexColor("#0F172A")
ROW_ALT = colors.HexColor("#111C33")
BLUE = colors.HexColor("#2563EB")
CYAN = colors.HexColor("#22D3EE")
PURPLE = colors.HexColor("#A855F7")
GREEN = colors.HexColor("#22C55E")
RED = colors.HexColor("#F43F5E")
ORANGE = colors.HexColor("#F59E0B")
WHITE = colors.HexColor("#F8FAFC")
MUTED = colors.HexColor("#94A3B8")
BORDER = colors.HexColor("#29415F")
PAGE_WIDTH, PAGE_HEIGHT = landscape(A4)
LOGO_PATH = Path(__file__).resolve().parent / "assets" / "gg-logo.jpg"


def format_currency(value, signed=False):
    amount = float(value or 0)
    formatted = f"TSh {abs(amount):,.0f}"
    if signed and amount > 0:
        return f"+ {formatted}"
    if signed and amount < 0:
        return f"- {formatted}"
    return formatted


def format_date(value):
    return value.strftime("%d %b %Y")


def _font_rules(record_count):
    if record_count <= 10:
        return 8.0, 4.0
    if record_count <= 18:
        return 7.0, 3.0
    if record_count <= 28:
        return 6.0, 2.0
    return 5.0, 1.5


def draw_page_background(pdf_canvas, _doc):
    pdf_canvas.saveState()
    pdf_canvas.setFillColor(NAVY)
    pdf_canvas.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, fill=1, stroke=0)
    pdf_canvas.setStrokeColor(BLUE)
    pdf_canvas.setLineWidth(1)
    pdf_canvas.line(8 * mm, 7 * mm, PAGE_WIDTH - 8 * mm, 7 * mm)
    pdf_canvas.setFont("Helvetica-Bold", 5.5)
    pdf_canvas.setFillColor(WHITE)
    pdf_canvas.drawString(8 * mm, 3.6 * mm, "GG GAMING HUB INVENTORY TRACKER")
    pdf_canvas.setFillColor(MUTED)
    pdf_canvas.drawCentredString(PAGE_WIDTH / 2, 3.6 * mm, "LOCAL SQLITE REPORT")
    pdf_canvas.setFillColor(CYAN)
    pdf_canvas.drawRightString(PAGE_WIDTH - 8 * mm, 3.6 * mm, "ONE-PAGE REPORT")
    pdf_canvas.restoreState()


def draw_page_header(generated, record_count):
    styles = getSampleStyleSheet()
    title = ParagraphStyle(
        "GamingTitle", parent=styles["Normal"], fontName="Helvetica-Bold",
        fontSize=15, leading=16, textColor=colors.white,
    )
    subtitle = ParagraphStyle(
        "GamingSubtitle", parent=styles["Normal"], fontName="Helvetica-Bold",
        fontSize=7.5, leading=9, textColor=PURPLE, spaceBefore=1,
    )
    info_label = ParagraphStyle(
        "InfoLabel", parent=styles["Normal"], fontName="Helvetica-Bold",
        fontSize=5.5, leading=7, textColor=MUTED, alignment=TA_CENTER,
    )
    info_value = ParagraphStyle(
        "InfoValue", parent=styles["Normal"], fontName="Helvetica-Bold",
        fontSize=8, leading=9, textColor=colors.white, alignment=TA_CENTER,
    )
    logo = Image(str(LOGO_PATH), width=16 * mm, height=16 * mm)
    badge_box = Table([[logo]], colWidths=[16 * mm], rowHeights=[16 * mm])
    badge_box.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), BLUE),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("BOX", (0, 0), (-1, -1), 0.6, CYAN),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    left = Table([[
        badge_box,
        [Paragraph("GG GAMING HUB", title), Paragraph("INVENTORY REPORT", subtitle)],
    ]], colWidths=[19 * mm, 170 * mm])
    left.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (0, 0), 3 * mm),
    ]))
    right = Table([[
        [Paragraph("GENERATED", info_label), Paragraph(generated.upper(), info_value)],
        [Paragraph("RECORDS", info_label), Paragraph(str(record_count), info_value)],
    ]], colWidths=[39 * mm, 27 * mm])
    right.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 2 * mm),
        ("RIGHTPADDING", (0, 0), (-1, -1), 2 * mm),
        ("LINEBEFORE", (1, 0), (1, 0), 0.5, BORDER),
    ]))
    header = Table([[left, right]], colWidths=[189 * mm, 88 * mm], rowHeights=[21 * mm])
    header.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), PANEL),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LINEBELOW", (0, 0), (-1, -1), 1.2, CYAN),
        ("LEFTPADDING", (0, 0), (0, 0), 3 * mm),
        ("RIGHTPADDING", (1, 0), (1, 0), 3 * mm),
    ]))
    return header


def build_report_information(filters, total_count, shown_count):
    styles = getSampleStyleSheet()
    generated = timezone.localtime().strftime("%d %b %Y, %H:%M")
    start, end, search = filters.get("start_date"), filters.get("end_date"), filters.get("search")
    if start and end:
        filter_text = f"{format_date(start)} - {format_date(end)}"
    elif start:
        filter_text = f"From {format_date(start)}"
    elif end:
        filter_text = f"Through {format_date(end)}"
    else:
        filter_text = "All Records"
    if search:
        filter_text += f" / Search: {escape(search)}"
    text = (
        f"<b>Generated:</b> {generated} &nbsp;&nbsp; | &nbsp;&nbsp; "
        f"<b>Records:</b> {total_count} &nbsp;&nbsp; | &nbsp;&nbsp; "
        f"<b>Filter:</b> {filter_text}"
    )
    info_style = ParagraphStyle(
        "ReportInfo", parent=styles["Normal"], fontName="Helvetica",
        fontSize=6.5, leading=8, textColor=MUTED,
    )
    content = [[Paragraph(text, info_style)]]
    if total_count > shown_count:
        notice = ParagraphStyle(
            "LimitNotice", parent=info_style, fontName="Helvetica-Bold",
            fontSize=6, leading=7, textColor=ORANGE,
        )
        content.append([Paragraph(
            f"Showing latest {shown_count} of {total_count} matching records", notice
        )])
    height = 8 * mm if total_count > shown_count else 6.5 * mm
    table = Table(content, colWidths=[277 * mm], rowHeights=None)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), PANEL),
        ("BOX", (0, 0), (-1, -1), 0.4, CYAN),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 3 * mm),
        ("TOPPADDING", (0, 0), (-1, -1), 1.2 * mm),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1.2 * mm),
    ]))
    table._requested_height = height
    return table


def build_summary_section(summary):
    styles = getSampleStyleSheet()
    label = ParagraphStyle(
        "SummaryLabel", parent=styles["Normal"], fontName="Helvetica-Bold",
        fontSize=6, leading=7, textColor=MUTED,
    )
    value_base = ParagraphStyle(
        "SummaryValue", parent=styles["Normal"], fontName="Helvetica-Bold",
        fontSize=9, leading=10, textColor=WHITE,
    )
    profit = float(summary["total_profit"] or 0)
    cards = [
        ("TOTAL INVESTMENT", format_currency(summary["total_investment"]), BLUE),
        ("TOTAL REVENUE", format_currency(summary["total_revenue"]), PURPLE),
        ("TOTAL PROFIT", format_currency(summary["total_profit"], signed=True), GREEN if profit > 0 else RED if profit < 0 else MUTED),
        ("QTY BOUGHT", str(summary["total_qty_bought"]), CYAN),
        ("QTY SOLD", str(summary["total_qty_sold"]), PURPLE),
        ("QTY REMAINING", str(summary["total_qty_remaining"]), BLUE),
    ]
    row = []
    commands = [
        ("BACKGROUND", (0, 0), (-1, -1), PANEL),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("BOX", (0, 0), (-1, -1), 0.4, BORDER),
        ("INNERGRID", (0, 0), (-1, -1), 0.4, BORDER),
        ("LEFTPADDING", (0, 0), (-1, -1), 3 * mm),
        ("TOPPADDING", (0, 0), (-1, -1), 2.2 * mm),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.2 * mm),
    ]
    for index, (card_label, card_value, accent) in enumerate(cards):
        value_style = ParagraphStyle(f"SummaryValue{index}", parent=value_base, textColor=accent)
        row.append([Paragraph(card_label, label), Spacer(1, 1 * mm), Paragraph(card_value, value_style)])
        commands.append(("LINEABOVE", (index, 0), (index, 0), 1.2, accent))
    table = Table([row], colWidths=[46.16 * mm] * 6, rowHeights=[17 * mm])
    table.setStyle(TableStyle(commands))
    return table


def build_inventory_table(records, available_height):
    count = len(records)
    base_font, base_padding = _font_rules(count)
    row_count = max(count + 1, 2)
    max_row_points = (available_height / row_count)
    font_size = min(base_font, max(4.5, max_row_points * 0.43))
    padding_floor = 0.6 if count > 28 else 0.8
    padding = min(base_padding, max(padding_floor, (max_row_points - font_size * 2.05) / 2))
    product_style = ParagraphStyle(
        "ProductCell", fontName="Helvetica-Bold", fontSize=max(4.5, font_size - 0.2),
        leading=max(4.6, font_size), textColor=WHITE, alignment=TA_LEFT,
        splitLongWords=True,
    )
    rows = [["#", "DATE", "PRODUCT", "BUY PRICE", "BOUGHT", "SELL PRICE", "SOLD", "LEFT", "TOTAL COST", "REVENUE", "PROFIT"]]
    for index, record in enumerate(records, 1):
        product_limit = 54 if count > 28 else 62
        product = record.product if len(record.product) <= product_limit else f"{record.product[:product_limit - 3]}..."
        rows.append([
            str(index), format_date(record.date).upper(), Paragraph(escape(product), product_style),
            format_currency(record.buying_price), str(record.qty_bought),
            format_currency(record.selling_price), str(record.qty_sold),
            str(record.qty_remaining), format_currency(record.total_cost),
            format_currency(record.revenue), format_currency(record.profit, signed=True),
        ])
    widths = [13.85, 22.16, 58.17, 27.7, 16.62, 27.7, 16.62, 16.62, 27.7, 24.93, 24.93]
    table = Table(rows, colWidths=[width * mm for width in widths])
    style = [
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#312E81")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), min(6.5, font_size)),
        ("LEADING", (0, 0), (-1, 0), min(7, font_size * 1.1)),
        ("ALIGN", (0, 0), (-1, 0), "CENTER"),
        ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
        ("FONTSIZE", (0, 1), (-1, -1), font_size),
        ("LEADING", (0, 1), (-1, -1), max(4.6, font_size)),
        ("TEXTCOLOR", (0, 1), (-1, -1), WHITE),
        ("GRID", (0, 0), (-1, -1), 0.3, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), padding),
        ("BOTTOMPADDING", (0, 0), (-1, -1), padding),
        ("LEFTPADDING", (0, 0), (-1, -1), 1.1 * mm),
        ("RIGHTPADDING", (0, 0), (-1, -1), 1.1 * mm),
        ("ALIGN", (0, 1), (0, -1), "CENTER"),
        ("TEXTCOLOR", (1, 1), (1, -1), MUTED),
        ("ALIGN", (3, 1), (3, -1), "RIGHT"),
        ("ALIGN", (4, 1), (4, -1), "CENTER"),
        ("ALIGN", (5, 1), (5, -1), "RIGHT"),
        ("ALIGN", (6, 1), (7, -1), "CENTER"),
        ("ALIGN", (8, 1), (10, -1), "RIGHT"),
    ]
    for row_index, record in enumerate(records, 1):
        style.append(("BACKGROUND", (0, row_index), (-1, row_index), PANEL if row_index % 2 else ROW_ALT))
        profit = float(record.profit)
        style.extend([
            ("TEXTCOLOR", (10, row_index), (10, row_index), GREEN if profit > 0 else RED if profit < 0 else MUTED),
            ("FONTNAME", (10, row_index), (10, row_index), "Helvetica-Bold"),
        ])
    table.setStyle(TableStyle(style))
    return table


def build_footer():
    styles = getSampleStyleSheet()
    left = ParagraphStyle("FooterLeft", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=5.5, textColor=WHITE)
    center = ParagraphStyle("FooterCenter", parent=left, alignment=TA_CENTER, textColor=MUTED)
    right = ParagraphStyle("FooterRight", parent=left, alignment=TA_CENTER, textColor=CYAN)
    footer = Table([[
        Paragraph("GG GAMING HUB INVENTORY TRACKER", left),
        Paragraph("LOCAL SQLITE REPORT", center),
        Paragraph("ONE-PAGE REPORT", right),
    ]], colWidths=[92.3 * mm] * 3, rowHeights=[7 * mm])
    footer.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), PANEL),
        ("LINEABOVE", (0, 0), (-1, -1), 1, BLUE),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (2, 0), (2, 0), "RIGHT"),
    ]))
    return footer


def generate_inventory_pdf(records, summary, filters, total_count=None):
    records = list(records)[:30]
    total_count = len(records) if total_count is None else total_count
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=landscape(A4), leftMargin=8 * mm, rightMargin=8 * mm,
        topMargin=7 * mm, bottomMargin=7 * mm, title="GG Gaming Hub One-Page Inventory Report",
        author="GG Gaming Hub Inventory Tracker",
    )
    generated_short = timezone.localtime().strftime("%d %b %Y")
    info_height = 8 * mm if total_count > len(records) else 6.5 * mm
    fixed_height = 21 * mm + info_height + 17 * mm + 4.5 * mm
    available_table_height = doc.height - fixed_height
    story = [
        draw_page_header(generated_short, total_count),
        Spacer(1, 1.5 * mm),
        build_report_information(filters, total_count, len(records)),
        Spacer(1, 1.5 * mm),
        build_summary_section(summary),
        Spacer(1, 1.5 * mm),
    ]
    if records:
        story.append(build_inventory_table(records, available_table_height))
    else:
        empty_style = ParagraphStyle(
            "EmptyReport", fontName="Helvetica-Bold", fontSize=13, leading=16,
            textColor=MUTED, alignment=TA_CENTER, borderColor=BORDER,
            borderWidth=0.5, borderPadding=15 * mm, backColor=PANEL,
        )
        story.append(Paragraph("NO INVENTORY RECORDS FOUND", empty_style))
    doc.build(story, onFirstPage=draw_page_background)
    buffer.seek(0)
    return buffer

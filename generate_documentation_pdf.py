import os
import sys
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, Image, KeepTogether
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY, TA_RIGHT
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    """Custom canvas to generate dynamic 'Page X of Y' footer and running headers."""
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        if self._pageNumber == 1:
            # Draw primary branding sidebars on cover page
            self.saveState()
            self.setFillColor(colors.HexColor("#0f172a")) # Slate 900
            self.rect(0, 0, 18, 792, fill=1, stroke=0)
            self.setFillColor(colors.HexColor("#0284c7")) # Sky 600
            self.rect(18, 0, 6, 792, fill=1, stroke=0)
            self.restoreState()
            return

        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b")) # Slate 500

        # Draw Running Header
        self.drawString(54, 750, "AI-Powered Network Analysis Platform — Enterprise Specification & Implementation Guide")
        self.setStrokeColor(colors.HexColor("#e2e8f0")) # Slate 200
        self.setLineWidth(0.75)
        self.line(54, 742, 558, 742)

        # Draw Running Footer
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(558, 40, page_text)
        self.drawString(54, 40, "CONFIDENTIAL — FOR ENTERPRISE DEPLOYMENT ONLY")
        self.line(54, 52, 558, 52)

        self.restoreState()

def create_pdf(output_filename="AI-Powered_Network_Analysis_Platform_Documentation.pdf"):
    # Setup document template with 0.75 inch margins (54 points)
    # Top and bottom margins are increased to 80 points to leave room for running header/footer
    doc = SimpleDocTemplate(
        output_filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=80,
        bottomMargin=80
    )

    styles = getSampleStyleSheet()

    # ── Custom Design Tokens ──────────────────────────────────────────────────
    PRIMARY_COLOR = colors.HexColor("#0f172a")    # Slate 900
    SECONDARY_COLOR = colors.HexColor("#0284c7")  # Sky 600
    TEXT_COLOR = colors.HexColor("#334155")       # Slate 700
    BG_LIGHT = colors.HexColor("#f8fafc")         # Slate 50
    BORDER_COLOR = colors.HexColor("#cbd5e1")     # Slate 300

    # ── Custom Typography Styles ──────────────────────────────────────────────
    title_style = ParagraphStyle(
        'CoverTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=28,
        leading=34,
        textColor=PRIMARY_COLOR,
        alignment=TA_LEFT
    )

    subtitle_style = ParagraphStyle(
        'CoverSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=13,
        leading=16,
        textColor=SECONDARY_COLOR,
        alignment=TA_LEFT
    )

    h1_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=15,
        leading=18,
        textColor=PRIMARY_COLOR,
        spaceBefore=22,
        spaceAfter=10,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'SubsectionHeading',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=SECONDARY_COLOR,
        spaceBefore=14,
        spaceAfter=6,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13.5,
        textColor=TEXT_COLOR,
        spaceAfter=8,
        alignment=TA_JUSTIFY
    )

    bullet_style = ParagraphStyle(
        'BulletCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13.5,
        textColor=TEXT_COLOR,
        leftIndent=15,
        firstLineIndent=-8,
        spaceAfter=5
    )

    code_style = ParagraphStyle(
        'CodeCustom',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=8,
        leading=10.5,
        textColor=colors.HexColor("#0f172a"),
        backColor=BG_LIGHT,
        borderColor=BORDER_COLOR,
        borderWidth=0.5,
        borderPadding=6,
        spaceAfter=8
    )

    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.white
    )

    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=10.5,
        textColor=TEXT_COLOR
    )

    table_cell_bold_style = ParagraphStyle(
        'TableCellBold',
        parent=table_cell_style,
        fontName='Helvetica-Bold'
    )

    flowables = []

    # =========================================================================
    # COVER PAGE
    # =========================================================================
    flowables.append(Spacer(1, 120))
    flowables.append(Paragraph("AEGIS-AI SECURITY BRAIN", title_style))
    flowables.append(Spacer(1, 8))
    flowables.append(Paragraph("Intelligent Intrusion Detection for IoT Networks", subtitle_style))
    flowables.append(Spacer(1, 6))
    flowables.append(Paragraph("Powered by Context-Aware Machine Learning & Explainable AI",
                               ParagraphStyle('CoverSub2', parent=styles['Normal'],
                                              fontName='Helvetica-Oblique', fontSize=10.5,
                                              leading=13, textColor=colors.HexColor("#475569"))))
    flowables.append(Spacer(1, 35))

    # Blue dividing accent line
    line_table = Table([[""]], colWidths=[504], rowHeights=[4])
    line_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), SECONDARY_COLOR),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    flowables.append(line_table)
    flowables.append(Spacer(1, 160))

    # Metadata Block
    meta_data = [
        [Paragraph("<b>Document Scope:</b> Enterprise Technical Design, Codebase Specification & Mathematical Validation", body_style)],
        [Paragraph("<b>Author / Lead Developer:</b> Lokesh Ramanathan Suresh", body_style)],
        [Paragraph("<b>Release State:</b> v2.0.0 (Production-Grade)", body_style)],
        [Paragraph(f"<b>Generation Timestamp:</b> {datetime.now().strftime('%B %d, %Y')}", body_style)],
        [Paragraph("<b>Classification:</b> Proprietary & Confidential Technical Specification", body_style)],
    ]
    meta_table = Table(meta_data, colWidths=[504])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), BG_LIGHT),
        ('BOX', (0,0), (-1,-1), 0.75, BORDER_COLOR),
        ('INNERGRID', (0,0), (-1,-1), 0.25, colors.HexColor("#f1f5f9")),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
    ]))
    flowables.append(meta_table)
    flowables.append(PageBreak())

    # =========================================================================
    # SECTION 1: INTRODUCTION AND CORE PURPOSE
    # =========================================================================
    flowables.append(Paragraph("1. Introduction & Executive Summary", h1_style))
    flowables.append(Paragraph(
        "Modern Internet of Things (IoT) environments present a massive security challenge. IoT ecosystems "
        "consist of highly heterogeneous hardware, running lightweight operating systems, and exhibiting "
        "vastly different network traffic profiles. For example, a smart camera continuously streams heavy, "
        "volumetric UDP video payloads, while a smart lock or temperature sensor generates small, periodic "
        "TCP state queries. ", body_style))
    flowables.append(Paragraph(
        "Traditional Intrusion Detection Systems (IDS) apply a single unified machine learning classifier to all "
        "network packets across the entire environment. This approach is highly vulnerable to false positives "
        "and false negatives. The high inter-class variance of device traffic forces a single classifier to make "
        "excessive compromises, leading to poor threat detection rates.", body_style))
    flowables.append(Paragraph(
        "<b>AI-Powered Network Analysis Platform</b> overcomes this limitation using a novel <b>Context-Aware Intrusion "
        "Detection System (CAIDS)</b> architecture. AI-Powered Network Analysis Platform divides network traffic into behavioral context groups "
        "using K-Means clustering. By routing incoming traffic to specialized, context-specific expert Random "
        "Forest models, AI-Powered Network Analysis Platform achieves state-of-the-art accuracy with sub-millisecond inspection latency.", body_style))
    flowables.append(Paragraph(
        "Key operational capabilities of AI-Powered Network Analysis Platform include:", body_style))
    flowables.append(Paragraph("• <b>Unsupervised Context Routing</b>: Automatically segments IoT devices into behavioral groups based on live traffic flows.", bullet_style))
    flowables.append(Paragraph("• <b>Context-Specific Experts</b>: Specializes machine learning parameters for camera networks, control networks, and administration networks.", bullet_style))
    flowables.append(Paragraph("• <b>Tiered Mitigations</b>: Enforces real-time firewall controls (Under Review, Block, Isolate) based on classification confidence.", bullet_style))
    flowables.append(Paragraph("• <b>Explainable Security</b>: Automatically formats SHAP and context details into actionable human-readable explanations.", bullet_style))
    flowables.append(Paragraph("• <b>Full-Stack Orchestration</b>: Seamlessly integrates FastAPI async endpoints with a secure React monitoring dashboard.", bullet_style))

    # =========================================================================
    # SECTION 2: MARKET APPLICATION & CORPORATE USE CASES
    # =========================================================================
    flowables.append(Paragraph("2. Market Context & Corporate Applicability", h1_style))
    flowables.append(Paragraph(
        "AI-Powered Network Analysis Platform is specifically engineered for critical enterprise infrastructure where availability, data "
        "integrity, and hardware reliability are paramount. It allows organizations to monitor thousands of "
        "distributed edge nodes without deploying heavy endpoint security agents.", body_style))

    # Corporate Use-Case Table
    use_case_data = [
        [
            Paragraph("<b>Industry</b>", table_header_style),
            Paragraph("<b>Target IoT Nodes</b>", table_header_style),
            Paragraph("<b>Mitigated Threats</b>", table_header_style),
            Paragraph("<b>AI-Powered Network Analysis Platform Value Proposition</b>", table_header_style)
        ],
        [
            Paragraph("Smart Utilities & Grids", table_cell_bold_style),
            Paragraph("Grid meters, line sensors, substation RTUs", table_cell_style),
            Paragraph("DDoS floods, volumetric service disruptions", table_cell_style),
            Paragraph("Ensures energy infrastructure availability by blocking rogue control commands.", table_cell_style)
        ],
        [
            Paragraph("Healthcare Systems", table_cell_bold_style),
            Paragraph("Insulin pumps, patient monitors, MRI machines", table_cell_style),
            Paragraph("Protocol injections, credential brute forcing", table_cell_style),
            Paragraph("Prevents threat actors from altering medical telemetry or hijacking pump rates.", table_cell_style)
        ],
        [
            Paragraph("Smart Factories (ICS)", table_cell_bold_style),
            Paragraph("PLCs, robotic controllers, safety relays", table_cell_style),
            Paragraph("Malware C2 beacons, network reconnaissance", table_cell_style),
            Paragraph("Isolates infected assembly units immediately, preventing lateral malware spread.", table_cell_style)
        ],
        [
            Paragraph("Connected Logistics", table_cell_bold_style),
            Paragraph("RFID scanners, GPS units, warehouse AGVs", table_cell_style),
            Paragraph("Man-in-the-Middle (MITM) redirection", table_cell_style),
            Paragraph("Maintains supply chain telemetry validity by dropping spoofed route updates.", table_cell_style)
        ],
        [
            Paragraph("Smart Commercial Buildings", table_cell_bold_style),
            Paragraph("HVAC controls, smart lock hubs, IP cameras", table_cell_style),
            Paragraph("Camera feed hijacking, unauthorized port scans", table_cell_style),
            Paragraph("Quarantines compromised smart locks and monitors building networks autonomously.", table_cell_style)
        ]
    ]

    # Columns: 100, 120, 120, 164 = 504 (Full printable width)
    use_case_table = Table(use_case_data, colWidths=[95, 120, 115, 174])
    use_case_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), PRIMARY_COLOR),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('GRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, BG_LIGHT])
    ]))
    flowables.append(use_case_table)
    flowables.append(PageBreak())

    # =========================================================================
    # SECTION 3: SYSTEM ARCHITECTURE & THREAT MITIGATION LOGIC
    # =========================================================================
    flowables.append(Paragraph("3. System Architecture & Operation", h1_style))
    flowables.append(Paragraph(
        "The AI-Powered Network Analysis Platform core engine operates as an inline inspection brain. Every network packet flow is converted "
        "into a structured vector of 39 numeric features (e.g., flow duration, packet rates, TCP flags, byte count). "
        "The system processes each input flow through a pipelined architectural model:", body_style))

    # ASCII Architecture block in code format
    architecture_diagram = (
        "┌─────────────────────────────────────────────────────────────┐\n"
        "│                      React Frontend (Vite)                   │\n"
        "│  Auth0 Secured  │  Live Feed  │  Metrics  │  IP Operations  │\n"
        "└──────────────────────────┬──────────────────────────────────┘\n"
        "                           │ REST API (HTTPS)\n"
        "                           ▼\n"
        "┌─────────────────────────────────────────────────────────────┐\n"
        "│                    FastAPI Backend (Python)                   │\n"
        "│                                                             │\n"
        "│  /inspect ──► Input Validation ──► StandardScaler Transform  │\n"
        "│                                            │                │\n"
        "│                                    K-Means Router (K=3)     │\n"
        "│                                   /        |        \\       │\n"
        "│                           Context-0    Context-1    Context-2│\n"
        "│                           [Camera]     [Control]    [Admin]  │\n"
        "│                           Expert RF    Expert RF    Expert RF│\n"
        "│                                   \\        |        /       │\n"
        "│                              Threat Level Classification    │\n"
        "│                                 Confidence Evaluation       │\n"
        "│                                            │                │\n"
        "│                              Actionable Explanation Builder │\n"
        "│                              + Automatic Firewall Rules     │\n"
        "└──────────────────────────┬──────────────────────────────────┘\n"
        "                           │ Model Persistence\n"
        "                           ▼\n"
        "                     ┌──────────────┐\n"
        "                     │    Models/   │\n"
        "                     │  scaler.jbl  │\n"
        "                     │ kmeans.jbl   │\n"
        "                     │ expert_0.jbl │\n"
        "                     └──────────────┘"
    )
    flowables.append(Paragraph(f"<pre>{architecture_diagram}</pre>", code_style))
    flowables.append(Spacer(1, 5))

    flowables.append(Paragraph("3.1 Core Pipeline Execution Steps", h2_style))
    flowables.append(Paragraph(
        "<b>1. Feature Scaling:</b> Incoming raw flow parameters are normalized using a pre-trained `StandardScaler`. "
        "This scales variables to unit variance, preventing high-magnitude features (like byte count) from drowning "
        "out critical boolean flags (like SYN/ACK counts).", body_style))
    flowables.append(Paragraph(
        "<b>2. K-Means Routing:</b> The scaled vector is passed to a `KMeans` router (configured with $K=3$). "
        "The routing model assigns the traffic to a behavioral cluster context. This separates device classes "
        "without requiring manual asset inventories.", body_style))
    flowables.append(Paragraph(
        "<b>3. Expert Classifier:</b> The vector is sent to the specialized `RandomForestClassifier` expert "
        "trained only on that cluster's historical traffic. This context-centric approach dramatically increases "
        "accuracy by eliminating inter-device background noise.", body_style))
    flowables.append(Paragraph(
        "<b>4. Threat Categorization:</b> If the expert model flags an attack, AI-Powered Network Analysis Platform analyzes the "
        "prediction confidence score. The confidence score acts as the single source of truth for the response action, "
        "governed by the Enterprise Mitigation Matrix below.", body_style))

    # Mitigation Matrix Table
    mitigation_data = [
        [
            Paragraph("<b>Verdict Tier</b>", table_header_style),
            Paragraph("<b>Confidence Threshold</b>", table_header_style),
            Paragraph("<b>Operational Firewall Action</b>", table_header_style),
            Paragraph("<b>System State Enforcement</b>", table_header_style)
        ],
        [
            Paragraph("<b>🔴 ISOLATED</b>", table_cell_style),
            Paragraph("Confidence ≥ 92.0%", table_cell_style),
            Paragraph("Total Network Isolation", table_cell_style),
            Paragraph("IP blacklisted. Device isolated on VLAN to block lateral spread.", table_cell_style)
        ],
        [
            Paragraph("<b>🟠 BLOCKED</b>", table_cell_style),
            Paragraph("85.0% ≤ Confidence < 92.0%", table_cell_style),
            Paragraph("Traffic Dropped", table_cell_style),
            Paragraph("Attacking IP added to firewall blacklist. Flow terminated.", table_cell_style)
        ],
        [
            Paragraph("<b>🟡 UNDER REVIEW</b>", table_cell_style),
            Paragraph("70.0% ≤ Confidence < 85.0%<br/><i>(Also applied to uncertain benign)</i>", table_cell_style),
            Paragraph("Analyst Flagged", table_cell_style),
            Paragraph("IP flagged in feed. Traffic allowed under close logging.", table_cell_style)
        ],
        [
            Paragraph("<b>🟢 SAFE</b>", table_cell_style),
            Paragraph("Confidence ≥ 85.0% (Benign)", table_cell_style),
            Paragraph("Traffic Allowed", table_cell_style),
            Paragraph("No actions taken. Traffic passes through without delay.", table_cell_style)
        ]
    ]
    mitigation_table = Table(mitigation_data, colWidths=[90, 120, 140, 154])
    mitigation_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), PRIMARY_COLOR),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('GRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, BG_LIGHT])
    ]))
    flowables.append(mitigation_table)
    flowables.append(PageBreak())

    # =========================================================================
    # SECTION 4: CODEBASE AND DIRECTORY SPECIFICATION
    # =========================================================================
    flowables.append(Paragraph("4. Codebase Layout & Component Breakdown", h1_style))
    flowables.append(Paragraph(
        "AI-Powered Network Analysis Platform is structured into two main layers: a high-performance Python FastAPI backend and an interactive "
        "React + Vite frontend dashboard.", body_style))

    # Directory listing table
    dir_data = [
        [Paragraph("<b>Directory / File</b>", table_header_style), Paragraph("<b>Structural Purpose & Operational Role</b>", table_header_style)],
        [
            Paragraph("<b>📂 app/</b>", table_cell_bold_style),
            Paragraph("FastAPI backend application source.", table_cell_style)
        ],
        [
            Paragraph("  └── api.py", table_cell_style),
            Paragraph("Main router containing API endpoints, asynchronous packet inspection logic, firewall state management, and real-time statistics.", table_cell_style)
        ],
        [
            Paragraph("<b>📂 frontend/</b>", table_cell_bold_style),
            Paragraph("React 19 + Vite 8 user interface dashboard source.", table_cell_style)
        ],
        [
            Paragraph("  └── 📂 src/components/", table_cell_style),
            Paragraph("Modular UI elements including <code>LiveFeed</code>, <code>MetricCards</code>, <code>ThreatChart</code>, <code>SessionIntelligence</code>, and <code>ModelPerformance</code>.", table_cell_style)
        ],
        [
            Paragraph("  └── src/App.jsx", table_cell_style),
            Paragraph("Main layout orchestrating sub-components and establishing API polling links.", table_cell_style)
        ],
        [
            Paragraph("<b>📂 models/</b>", table_cell_bold_style),
            Paragraph("Serialized joblib binaries containing scaler, KMeans router, and three expert Random Forest models.", table_cell_style)
        ],
        [
            Paragraph("<b>📂 results/</b>", table_cell_bold_style),
            Paragraph("Visual output graphs and raw metric classification reports.", table_cell_style)
        ],
        [
            Paragraph("📄 content_aware_ides.py", table_cell_bold_style),
            Paragraph("Primary training pipeline. Merges source CSVs, trains StandardScaler, fits K-Means, segments datasets, and exports the expert models.", table_cell_style)
        ],
        [
            Paragraph("📄 evaluation.py", table_cell_bold_style),
            Paragraph("Mathematical test suite. Tests system accuracy, generates confusion matrices, and writes evaluation files.", table_cell_style)
        ]
    ]
    dir_table = Table(dir_data, colWidths=[150, 354])
    dir_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), PRIMARY_COLOR),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('GRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, BG_LIGHT])
    ]))
    flowables.append(dir_table)
    flowables.append(Spacer(1, 10))

    # =========================================================================
    # SECTION 5: API ENDPOINTS SPECIFICATION
    # =========================================================================
    flowables.append(Paragraph("5. API Specifications", h1_style))
    flowables.append(Paragraph(
        "AI-Powered Network Analysis Platform exposes REST endpoints for network integration. The main inspection pipeline is fully async "
        "to handle intensive traffic streams without blocking.", body_style))

    api_data = [
        [
            Paragraph("<b>Method</b>", table_header_style),
            Paragraph("<b>Endpoint Path</b>", table_header_style),
            Paragraph("<b>Description</b>", table_header_style),
            Paragraph("<b>Response Format</b>", table_header_style)
        ],
        [
            Paragraph("<code>GET</code>", table_cell_style),
            Paragraph("/health", table_cell_style),
            Paragraph("Returns status of model loading and count of blacklisted/isolated IPs.", table_cell_style),
            Paragraph("JSON", table_cell_style)
        ],
        [
            Paragraph("<code>GET</code>", table_cell_style),
            Paragraph("/stats", table_cell_style),
            Paragraph("Provides cumulative packet totals, attack counts, and mean confidence scores.", table_cell_style),
            Paragraph("JSON", table_cell_style)
        ],
        [
            Paragraph("<code>POST</code>", table_cell_style),
            Paragraph("/inspect", table_cell_style),
            Paragraph("Executes the CAIDS pipeline on a packet's features.", table_cell_style),
            Paragraph("JSON", table_cell_style)
        ],
        [
            Paragraph("<code>GET</code>", table_cell_style),
            Paragraph("/blacklist", table_cell_style),
            Paragraph("Lists all currently blocked IP addresses.", table_cell_style),
            Paragraph("List[str]", table_cell_style)
        ],
        [
            Paragraph("<code>POST</code>", table_cell_style),
            Paragraph("/blacklist/{ip}", table_cell_style),
            Paragraph("Manually appends an IP address to the firewall blacklist.", table_cell_style),
            Paragraph("JSON", table_cell_style)
        ]
    ]
    api_table = Table(api_data, colWidths=[55, 95, 234, 120])
    api_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), PRIMARY_COLOR),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('GRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, BG_LIGHT])
    ]))
    flowables.append(api_table)
    flowables.append(Spacer(1, 8))

    flowables.append(Paragraph("Sample Payload for Packet Inspection (/inspect):", h2_style))
    sample_request = (
        "// POST Request Schema\n"
        "{\n"
        "  \"source_ip\": \"192.168.1.145\",\n"
        "  \"features\": [0.005, 124.0, 2.0, 488.0, 0, 1, 0, ..., 0.5] // 39 network parameters\n"
        "}\n\n"
        "// POST Response Schema\n"
        "{\n"
        "  \"Security Status\": \"ATTACK DETECTED\",\n"
        "  \"Threat Level\": \"blocked\",\n"
        "  \"Device Context\": 1,\n"
        "  \"Confidence\": \"91.4%\",\n"
        "  \"Explanation\": \"Active port scanning confirmed. Source IP systematically probing device services.\",\n"
        "  \"Mitigation\": \"BLOCKED — Port Reconnaissance\",\n"
        "  \"Is Attack\": true,\n"
        "  \"Attack Type\": \"Port Reconnaissance\"\n"
        "}"
    )
    flowables.append(Paragraph(f"<pre>{sample_request}</pre>", code_style))
    flowables.append(PageBreak())

    # =========================================================================
    # SECTION 6: EMPIRICAL PERFORMANCE & MODEL PERFORMANCE
    # =========================================================================
    flowables.append(Paragraph("6. Empirical Performance & Mathematical Efficacy", h1_style))
    flowables.append(Paragraph(
        "AI-Powered Network Analysis Platform's Context-Aware (CAIDS) architecture was validated against a single-model baseline classifier. "
        "Both models were trained and evaluated on the <b>CIC IoT Dataset 2023</b> (712,311 packets in the evaluation subset).", body_style))

    # Model Comparison Table
    comparison_data = [
        [
            Paragraph("<b>Evaluation Metric</b>", table_header_style),
            Paragraph("<b>Baseline RF Classifier</b>", table_header_style),
            Paragraph("<b>AI-Powered Network Analysis Platform CAIDS (Global)</b>", table_header_style),
            Paragraph("<b>Net Gain / Improvement</b>", table_header_style)
        ],
        [
            Paragraph("Accuracy", table_cell_bold_style),
            Paragraph("~94.00%", table_cell_style),
            Paragraph("<b>99.03%</b>", table_cell_style),
            Paragraph("+5.03% reduction in error", table_cell_style)
        ],
        [
            Paragraph("Precision", table_cell_bold_style),
            Paragraph("~93.00%", table_cell_style),
            Paragraph("<b>99.77%</b>", table_cell_style),
            Paragraph("Drastic reduction in false alarms", table_cell_style)
        ],
        [
            Paragraph("Recall", table_cell_bold_style),
            Paragraph("~94.00%", table_cell_style),
            Paragraph("<b>99.23%</b>", table_cell_style),
            Paragraph("Higher overall threat catch rate", table_cell_style)
        ],
        [
            Paragraph("F1-Score", table_cell_bold_style),
            Paragraph("~93.50%", table_cell_style),
            Paragraph("<b>99.50%</b>", table_cell_style),
            Paragraph("+6.00% harmonic mean enhancement", table_cell_style)
        ]
    ]
    comparison_table = Table(comparison_data, colWidths=[120, 120, 134, 130])
    comparison_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), PRIMARY_COLOR),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('GRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, BG_LIGHT])
    ]))
    flowables.append(comparison_table)
    flowables.append(Spacer(1, 10))

    flowables.append(Paragraph("6.1 Detailed Breakdown of Expert Context Sub-Models", h2_style))

    # Context specific metrics table
    context_perf_data = [
        [
            Paragraph("<b>Context Group</b>", table_header_style),
            Paragraph("<b>Packet Volume</b>", table_header_style),
            Paragraph("<b>Accuracy</b>", table_header_style),
            Paragraph("<b>Precision</b>", table_header_style),
            Paragraph("<b>Recall</b>", table_header_style),
            Paragraph("<b>F1-Score</b>", table_header_style)
        ],
        [
            Paragraph("Context 0 (Smart Cameras)", table_cell_bold_style),
            Paragraph("548,619 packets", table_cell_style),
            Paragraph("99.91%", table_cell_style),
            Paragraph("99.98%", table_cell_style),
            Paragraph("99.93%", table_cell_style),
            Paragraph("99.96%", table_cell_style)
        ],
        [
            Paragraph("Context 1 (Control Nodes)", table_cell_bold_style),
            Paragraph("101,789 packets", table_cell_style),
            Paragraph("93.68%", table_cell_style),
            Paragraph("98.20%", table_cell_style),
            Paragraph("94.21%", table_cell_style),
            Paragraph("96.16%", table_cell_style)
        ],
        [
            Paragraph("Context 2 (Admin Interfaces)", table_cell_bold_style),
            Paragraph("61,903 packets", table_cell_style),
            Paragraph("100.00%", table_cell_style),
            Paragraph("100.00%", table_cell_style),
            Paragraph("100.00%", table_cell_style),
            Paragraph("100.00%", table_cell_style)
        ]
    ]
    context_perf_table = Table(context_perf_data, colWidths=[144, 90, 68, 68, 68, 66])
    context_perf_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), PRIMARY_COLOR),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 5),
        ('RIGHTPADDING', (0,0), (-1,-1), 5),
        ('GRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, BG_LIGHT])
    ]))
    flowables.append(context_perf_table)
    flowables.append(Spacer(1, 12))

    # Confusion matrix image embed
    cm_image_path = "results/global_cm.png"
    if os.path.exists(cm_image_path):
        try:
            # Draw standard scaled matplotlib image (width=3.6 inches, height=2.7 inches)
            # Keeping within 504 pt width boundary (3.6 inches = 259.2 points)
            img = Image(cm_image_path, width=3.6*inch, height=2.7*inch)
            img.hAlign = 'CENTER'
            flowables.append(KeepTogether([
                Paragraph("<b>Figure 6.1: Global Confusion Matrix (True Status vs predicted verdict)</b>",
                          ParagraphStyle('FigTitle', parent=styles['Normal'], fontName='Helvetica-Bold',
                                         fontSize=8.5, textColor=PRIMARY_COLOR, alignment=TA_CENTER,
                                         spaceAfter=6)),
                img,
                Spacer(1, 8)
            ]))
        except Exception as e:
            flowables.append(Paragraph(f"<i>[Graph loading failed: {e}]</i>", body_style))
    else:
        flowables.append(Paragraph("<i>[Figure 6.1: Global Confusion Matrix is unavailable. Run evaluation.py to generate it.]</i>", body_style))

    flowables.append(PageBreak())

    # =========================================================================
    # SECTION 7: DEPLOYMENT GUIDE
    # =========================================================================
    flowables.append(Paragraph("7. Enterprise Setup & Deployment Guide", h1_style))
    flowables.append(Paragraph(
        "Deploying AI-Powered Network Analysis Platform into a corporate environment requires a local server hosting the FastAPI backend "
        "and client dashboards querying it via HTTPS.", body_style))

    flowables.append(Paragraph("7.1 API Server Setup", h2_style))
    backend_setup_code = (
        "# Create Python Virtual Environment\n"
        "python -m venv venv\n"
        "source venv/bin/activate\n\n"
        "# Install core system dependencies\n"
        "pip install -r requirements.txt\n\n"
        "# Launch FastAPI REST backend server\n"
        "uvicorn app.api:app --reload --host 0.0.0.0 --port 8000"
    )
    flowables.append(Paragraph(f"<pre>{backend_setup_code}</pre>", code_style))

    flowables.append(Paragraph("7.2 Model Retraining and Upgrades (Optional)", h2_style))
    flowables.append(Paragraph(
        "To update the context-aware routing cluster parameters or retrain expert classifiers "
        "with recent security signatures:", body_style))
    train_code = (
        "# Download CIC IoT 2023 dataset to: data/CIC_IOT_Dataset2023/\n"
        "# Execute the pipeline to fit StandardScaler, K-Means and expert classifiers\n"
        "python content_aware_ides.py\n\n"
        "# Execute unit tests and print mathematical verification metrics\n"
        "python evaluation.py"
    )
    flowables.append(Paragraph(f"<pre>{train_code}</pre>", code_style))

    flowables.append(Paragraph("7.3 Dashboard Setup (React + Vite)", h2_style))
    frontend_code = (
        "# Move into frontend directory\n"
        "cd frontend\n\n"
        "# Install node package managers\n"
        "npm install\n\n"
        "# Start hot-reloading development server\n"
        "npm run dev"
    )
    flowables.append(Paragraph(f"<pre>{frontend_code}</pre>", code_style))

    flowables.append(Paragraph("7.4 Identity Management Integration (Auth0)", h2_style))
    flowables.append(Paragraph(
        "The React monitoring console utilizes Auth0 for RBAC authentication. Set up your client application "
        "at manage.auth0.com with Callback/Logout URLs pointing to http://localhost:5173, then declare your credentials "
        "in a local environment file:", body_style))
    env_content = (
        "# Create frontend/.env file\n"
        "VITE_AUTH0_DOMAIN=your-tenant.auth0.com\n"
        "VITE_AUTH0_CLIENT_ID=your_client_id_here"
    )
    flowables.append(Paragraph(f"<pre>{env_content}</pre>", code_style))

    # Build document
    doc.build(flowables, canvasmaker=NumberedCanvas)
    print("✓ PDF successfully created.")

if __name__ == "__main__":
    create_pdf()

import os
import csv
import json
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

class ForensicReportGenerator:
    def __init__(self, case_metadata: dict, recovered_files: list, audit_logs: list):
        self.case_metadata = case_metadata
        self.recovered_files = recovered_files
        self.audit_logs = audit_logs

    def generate_pdf(self, output_path: str) -> bool:
        """Generates a professional forensic PDF report using ReportLab."""
        try:
            # Ensure folder exists
            os.makedirs(os.path.dirname(output_path), exist_ok=True)
            
            doc = SimpleDocTemplate(
                output_path,
                pagesize=letter,
                rightMargin=54, leftMargin=54, topMargin=54, bottomMargin=54
            )
            
            styles = getSampleStyleSheet()
            
            # Custom Elegant Styles
            title_style = ParagraphStyle(
                'TitleStyle',
                parent=styles['Heading1'],
                fontSize=22,
                textColor=colors.HexColor('#1E3A8A'), # Dark Blue accent
                spaceAfter=15,
                alignment=1 # Centered
            )
            
            subtitle_style = ParagraphStyle(
                'SubtitleStyle',
                parent=styles['Normal'],
                fontSize=10,
                textColor=colors.HexColor('#4B5563'),
                alignment=1,
                spaceAfter=25
            )
            
            h1_style = ParagraphStyle(
                'H1Style',
                parent=styles['Heading2'],
                fontSize=14,
                textColor=colors.HexColor('#0F172A'),
                spaceBefore=12,
                spaceAfter=6,
                borderColor=colors.HexColor('#CBD5E1'),
                borderWidth=1,
                borderPadding=4
            )
            
            bold_label_style = ParagraphStyle(
                'BoldLabel',
                parent=styles['Normal'],
                fontName='Helvetica-Bold',
                fontSize=10,
                textColor=colors.HexColor('#1E293B')
            )
            
            value_style = ParagraphStyle(
                'ValueStyle',
                parent=styles['Normal'],
                fontSize=10,
                textColor=colors.HexColor('#334155')
            )

            hash_style = ParagraphStyle(
                'HashStyle',
                parent=styles['Normal'],
                fontName='Courier',
                fontSize=8,
                textColor=colors.HexColor('#0F172A')
            )
            
            story = []
            
            # --- Cover/Header Page ---
            story.append(Spacer(1, 20))
            story.append(Paragraph("DIGITAL FORENSICS DELETED FILE RECOVERY REPORT", title_style))
            story.append(Paragraph(f"Generated on {self.case_metadata.get('created_at', '')}", subtitle_style))
            story.append(Spacer(1, 10))
            
            # Case Metadata Table
            story.append(Paragraph("Case Summary", h1_style))
            case_data = [
                [Paragraph("Case Reference ID:", bold_label_style), Paragraph(self.case_metadata.get("case_id", ""), value_style)],
                [Paragraph("Lead Forensic Examiner:", bold_label_style), Paragraph(self.case_metadata.get("examiner_name", ""), value_style)],
                [Paragraph("Target Disk Drive:", bold_label_style), Paragraph(self.case_metadata.get("target_drive", ""), value_style)],
                [Paragraph("Output Destination Directory:", bold_label_style), Paragraph(self.case_metadata.get("recovered_folder", ""), value_style)],
                [Paragraph("File Integrity Algorithm:", bold_label_style), Paragraph(self.case_metadata.get("hash_algorithm", "SHA-256"), value_style)],
                [Paragraph("Acquisition Status:", bold_label_style), Paragraph(self.case_metadata.get("status", "Completed"), value_style)]
            ]
            
            t_case = Table(case_data, colWidths=[180, 320])
            t_case.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
                ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#E2E8F0')),
                ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
                ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
                ('BOTTOMPADDING', (0,0), (-1,-1), 6),
                ('TOPPADDING', (0,0), (-1,-1), 6),
            ]))
            story.append(t_case)
            story.append(Spacer(1, 20))
            
            # Drive Properties
            story.append(Paragraph("Target Disk Parameters", h1_style))
            drive_info = self.case_metadata.get("drive_info", {})
            drive_data = [
                [Paragraph("File System:", bold_label_style), Paragraph(drive_info.get("file_system", "NTFS"), value_style)],
                [Paragraph("Total Capacity:", bold_label_style), Paragraph(drive_info.get("total_size", "Unknown"), value_style)],
                [Paragraph("Free Space:", bold_label_style), Paragraph(drive_info.get("free_space", "Unknown"), value_style)],
                [Paragraph("Physical Disk Type:", bold_label_style), Paragraph(drive_info.get("drive_type", "HDD"), value_style)],
                [Paragraph("Health Metric:", bold_label_style), Paragraph(drive_info.get("health_status", "Healthy"), value_style)]
            ]
            t_drive = Table(drive_data, colWidths=[180, 320])
            t_drive.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
                ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#E2E8F0')),
                ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
                ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
                ('BOTTOMPADDING', (0,0), (-1,-1), 6),
                ('TOPPADDING', (0,0), (-1,-1), 6),
            ]))
            story.append(t_drive)
            story.append(Spacer(1, 25))
            
            # --- Recovered Files ---
            story.append(Paragraph("Recovered Evidence Summary", h1_style))
            
            # Table Headers
            headers = ["Filename", "Extension", "Original Location", "Size", f"Integrity Hash ({self.case_metadata.get('hash_algorithm', 'SHA-256')})"]
            file_rows = [[Paragraph(f"<b>{h}</b>", bold_label_style) for h in headers]]
            
            for f in self.recovered_files:
                size_str = f"{f.get('file_size', 0) / 1024:.2f} KB" if f.get('file_size', 0) < 1024 * 1024 else f"{f.get('file_size', 0) / (1024 * 1024):.2f} MB"
                file_rows.append([
                    Paragraph(f.get("filename", ""), value_style),
                    Paragraph(f.get("extension", ""), value_style),
                    Paragraph(f.get("original_path", "")[:45] + ("..." if len(f.get("original_path", "")) > 45 else ""), value_style),
                    Paragraph(size_str, value_style),
                    Paragraph(f.get("file_hash", "N/A"), hash_style)
                ])
                
            t_files = Table(file_rows, colWidths=[100, 60, 140, 60, 140])
            t_files.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
                ('VALIGN', (0,0), (-1,-1), 'TOP'),
                ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')]),
                ('BOTTOMPADDING', (0,0), (-1,-1), 4),
                ('TOPPADDING', (0,0), (-1,-1), 4),
            ]))
            story.append(t_files)
            story.append(Spacer(1, 20))
            
            # --- Audit Log ---
            story.append(Paragraph("Examiner Audit Logs", h1_style))
            log_headers = ["Timestamp", "Action Done", "Parameters"]
            log_rows = [[Paragraph(f"<b>{h}</b>", bold_label_style) for h in log_headers]]
            
            for log in self.audit_logs:
                log_rows.append([
                    Paragraph(str(log.get("timestamp", "")), value_style),
                    Paragraph(log.get("action", ""), value_style),
                    Paragraph(log.get("details", "")[:60], value_style)
                ])
            t_logs = Table(log_rows, colWidths=[120, 150, 230])
            t_logs.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
                ('VALIGN', (0,0), (-1,-1), 'TOP'),
                ('BOTTOMPADDING', (0,0), (-1,-1), 4),
                ('TOPPADDING', (0,0), (-1,-1), 4),
            ]))
            story.append(t_logs)
            
            doc.build(story)
            return True
        except Exception as e:
            print(f"Error generating PDF report: {e}")
            return False

    def generate_csv(self, output_path: str) -> bool:
        """Generates a CSV export of recovered files metadata."""
        try:
            os.makedirs(os.path.dirname(output_path), exist_ok=True)
            with open(output_path, mode='w', newline='', encoding='utf-8') as f:
                writer = csv.writer(f)
                writer.writerow(["Case ID", "Filename", "Extension", "Original Path", "Destination Path", "File Size (Bytes)", "File Hash", "Recovery Status", "Recovered At"])
                for rf in self.recovered_files:
                    writer.writerow([
                        rf.get("case_id", ""),
                        rf.get("filename", ""),
                        rf.get("extension", ""),
                        rf.get("original_path", ""),
                        rf.get("destination_path", ""),
                        rf.get("file_size", 0),
                        rf.get("file_hash", ""),
                        rf.get("status", ""),
                        rf.get("recovered_at", "")
                    ])
            return True
        except Exception as e:
            print(f"Error generating CSV report: {e}")
            return False

    def generate_json(self, output_path: str) -> bool:
        """Generates a structured JSON export of the forensic case."""
        try:
            os.makedirs(os.path.dirname(output_path), exist_ok=True)
            report_data = {
                "case_metadata": self.case_metadata,
                "recovered_files": self.recovered_files,
                "audit_logs": self.audit_logs
            }
            with open(output_path, 'w', encoding='utf-8') as f:
                json.dump(report_data, f, indent=4, default=str)
            return True
        except Exception as e:
            print(f"Error generating JSON report: {e}")
            return False

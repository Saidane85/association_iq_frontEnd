import { Component, Input, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";

@Component({
  selector: 'app-credential-card',
  templateUrl: './credential-card.component.html',
  styleUrls: ['./credential-card.component.scss']
})
export class CredentialCardComponent implements OnInit {
  @Input() printableHtml: string | SafeHtml = ""
  @Input() title = "تم التسجيل بنجاح!"
  @Input() subtitle = "يمكنك طباعة بطاقة الاعتماد أدناه"

  sanitizedHtml: SafeHtml | null = null

  constructor(
    private sanitizer: DomSanitizer,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    if (this.printableHtml) {
      if (typeof this.printableHtml === 'string') {
        this.sanitizedHtml = this.sanitizer.bypassSecurityTrustHtml(this.printableHtml)
      } else {
        this.sanitizedHtml = this.printableHtml
      }
    }
  }

  printCredentials(): void {
    if (!this.printableHtml) {
      this.snackBar.open("لا توجد بطاقة اعتماد للطباعة", "إغلاق", {
        duration: 3000,
        horizontalPosition: "center",
        verticalPosition: "bottom",
      })
      return
    }

    const printWindow = window.open("", "_blank")
    if (printWindow) {
      // Convert SafeHtml to string if needed
      const htmlContent = typeof this.printableHtml === 'string' 
        ? this.printableHtml 
        : (this.printableHtml.toString ? this.printableHtml.toString() : "")
        
      printWindow.document.write(htmlContent)
      printWindow.document.close()
      printWindow.focus()

      // Give the browser a moment to load any styles or images
      setTimeout(() => {
        printWindow.print()
      }, 500)
    } else {
      this.snackBar.open("يرجى السماح بالنوافذ المنبثقة لطباعة بطاقة الاعتماد", "إغلاق", {
        duration: 5000,
        horizontalPosition: "center",
        verticalPosition: "bottom",
      })
    }
  }
}

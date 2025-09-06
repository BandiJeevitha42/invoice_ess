import jsPDF from 'jspdf';
import { format } from 'date-fns';

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface InvoiceData {
  companyName: string;
  companyAddress: string;
  companyEmail: string;
  companyPhone: string;
  clientName: string;
  clientAddress: string;
  clientEmail: string;
  clientGSTIN: string;
  clientPAN: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  items: InvoiceItem[];
  gstRate: number;
  tdsRate: number;
  advanceAmount: number;
  notes: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  ifscCode: string;
  branch: string;
  printLogStatus: string;
}

// Color constants matching the brand theme
type Rgb = [number, number, number];
const COLORS: Record<string, Rgb> = {
  primaryBlue: [59, 130, 246],
  primaryOrange: [249, 115, 22],
  darkBlue: [30, 64, 175],
  lightBlue: [147, 197, 253],
  white: [255, 255, 255],
  black: [0, 0, 0],
  gray: [107, 114, 128],
  lightGray: [243, 244, 246],
  red: [220, 38, 38],
  green: [34, 197, 94]
};

const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });

const getStatusColor = (status: string): Rgb => {
  switch (status.toLowerCase()) {
    case 'approved':
      return [0, 128, 0]; // Green
    case 'completed':
      return [0, 102, 255]; // Blue
    case 'pending':
      return [255, 165, 0]; // Orange
    case 'rejected':
      return [255, 0, 0]; // Red
    default:
      return [128, 128, 128]; // Gray
  }
};

const getStatusText = (status: string) => {
  return status.charAt(0).toUpperCase() + status.slice(1);
};

export const generateInvoicePDF = async (data: InvoiceData): Promise<void> => {
  try {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - (2 * margin);

    // Helpers
    const fmtINR = (n: number) => `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n))}`;
    
    // Add rupee symbol image
    const addRupeeSymbol = async (x: number, y: number, size: number = 4) => {
      try {
        const rupeeUrl = new URL('../assets/image.png', import.meta.url).href;
        const rupeeImg = await loadImage(rupeeUrl);
        pdf.addImage(rupeeImg, 'PNG', x, y, size, size);
      } catch {}
    };

    // Calculate totals according to required logic
    const grossTotal = data.items.reduce((sum, item) => sum + item.amount, 0);
    const netSubtotal = grossTotal - data.advanceAmount;
    const gstAmount = (netSubtotal * data.gstRate) / 100;
    const tdsAmount = (netSubtotal * data.tdsRate) / 100;
    const totalPayable = netSubtotal + gstAmount - tdsAmount;

       // Header with gradient background
       pdf.setFillColor(...COLORS.primaryBlue);
       pdf.rect(0, 0, pageWidth, 40, 'F');
       
       // Logo area with border
       pdf.setDrawColor(...COLORS.primaryOrange);
       pdf.setLineWidth(2);
       pdf.rect(margin, 8, 24, 24);
   
       // Company logo
       const logoUrl = new URL('../assets/logo.png', import.meta.url).href;
       const logoImg = await loadImage(logoUrl);
       pdf.addImage(logoImg, 'PNG', margin + 1.5, 9.5, 21, 21);
       
       // Company name
       pdf.setFont('helvetica', 'bold');
       pdf.setTextColor(...COLORS.white);
       pdf.setFontSize(16);
       pdf.text(data.companyName || 'COMPANY NAME', margin + 30, 20);
    
    // Service Invoice subtitle with neon orange bar
    pdf.setFillColor(...COLORS.primaryOrange);
    pdf.rect(0, 40, pageWidth, 8, 'F');
    pdf.setTextColor(...COLORS.white);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    pdf.text('SERVICE INVOICE', margin, 46);
    
    // Print Log Status Badge
    
    const statusColor = getStatusColor(data.printLogStatus);
    const statusText = getStatusText(data.printLogStatus);
    pdf.setFillColor(...statusColor);
    pdf.roundedRect(pageWidth - 50, 42, 40, 6, 2, 2, 'F');
    pdf.setTextColor(...COLORS.white);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.text(statusText, pageWidth - 30, 46);

    let yPosition = 60;

    // Invoice Details Section
    pdf.setFillColor(...COLORS.lightGray);
    pdf.rect(margin, yPosition, contentWidth, 8, 'F');
    pdf.setTextColor(...COLORS.darkBlue);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('INVOICE DETAILS', margin + 5, yPosition + 6);
//STATUS
    // Status stamp/logo at right side of the invoice details header
    if (data.printLogStatus) {
      const status = data.printLogStatus.toLowerCase();
      let assetName: string | null = null;
      if (status === 'pending') assetName = '../assets/image3.png';
      else if (status === 'completed') assetName = '../assets/image2.png';
      else if (status === 'approved') assetName = '../assets/image4.png';
      else if (status === 'rejected') assetName = '../assets/image1.png';
      if (assetName) {
        try {
          const stampUrl = new URL(assetName, import.meta.url).href;
          const stampImg = await loadImage(stampUrl);
          const stampW = 42;
          const stampH = 42;
          const stampX = pageWidth - margin - stampW;
          const stampY = yPosition - 0; // align near header bar
          pdf.addImage(stampImg, 'PNG', stampX, stampY, stampW, stampH);
        } catch {}
      }
    }
    yPosition += 15;

    
       // Invoice details in single column layout
       const leftCol = margin;
    
       pdf.setTextColor(...COLORS.black);
       pdf.setFont('helvetica', 'normal');
       pdf.setFontSize(10);
       
       // Details
       pdf.text(`Invoice Number: ${data.invoiceNumber}`, leftCol, yPosition);
       pdf.text(`Invoice Date: ${format(new Date(data.invoiceDate), 'dd/MM/yyyy')}`, leftCol, yPosition + 5);
       pdf.text(`Due Date: ${format(new Date(data.dueDate), 'dd/MM/yyyy')}`, leftCol, yPosition + 10);
       pdf.text(`Print Log Status: ${statusText}`, leftCol, yPosition + 15);
       pdf.text(`GST Rate: ${data.gstRate}%`, leftCol, yPosition + 20);
       pdf.text(`TDS Rate: ${data.tdsRate}%`, leftCol, yPosition + 25);
       
       yPosition += 35;

       // Company and Client Information (stacked)
       pdf.setFillColor(...COLORS.lightGray);
       pdf.rect(margin, yPosition, contentWidth, 8, 'F');
       pdf.setTextColor(...COLORS.darkBlue);
       pdf.setFont('helvetica', 'bold');
       pdf.setFontSize(12);
       pdf.text('COMPANY & CLIENT INFORMATION', margin + 5, yPosition + 6);
       yPosition += 15;
   
       // Company Information (Issued From)
       pdf.setTextColor(...COLORS.black);
       pdf.setFont('helvetica', 'bold');
       pdf.setFontSize(11);
       pdf.text('Issued From:', margin, yPosition);
       pdf.setFont('helvetica', 'normal');
       pdf.setFontSize(10);
       pdf.text(data.companyName, margin, yPosition + 5);
       pdf.text(data.companyAddress, margin, yPosition + 10);
       pdf.text(`Email: ${data.companyEmail}`, margin, yPosition + 15);
       pdf.text(`Phone: ${data.companyPhone}`, margin, yPosition + 20);
   
       yPosition += 30;
   
       // Client Information (Bill To)
       pdf.setFont('helvetica', 'bold');
       pdf.setFontSize(11);
       pdf.text('Bill To:', margin, yPosition);
       pdf.setFont('helvetica', 'normal');
       pdf.setFontSize(10);
       pdf.text(data.clientName || 'Client Name', margin, yPosition + 5);
       pdf.text(data.clientAddress || 'Client Address', margin, yPosition + 10);
       pdf.text(`Email: ${data.clientEmail || 'client@email.com'}`, margin, yPosition + 15);
       pdf.text(`GSTIN: ${data.clientGSTIN || 'N/A'}`, margin, yPosition + 20);
       pdf.text(`PAN: ${data.clientPAN || 'N/A'}`, margin, yPosition + 25);
   
       yPosition += 35;

   

    // Service Items Table
    pdf.setFillColor(...COLORS.lightGray);
    pdf.rect(margin, yPosition, contentWidth, 8, 'F');
    pdf.setTextColor(...COLORS.darkBlue);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('SERVICE ITEMS', margin + 5, yPosition + 6);
    yPosition += 15;

    // Table headers
    const colWidths = [80, 20, 25, 30, 35];
    const colPositions = [margin, margin + colWidths[0], margin + colWidths[0] + colWidths[1], margin + colWidths[0] + colWidths[1] + colWidths[2], margin + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3]];
    
    pdf.setFillColor(...COLORS.primaryBlue);
    pdf.rect(margin, yPosition, contentWidth, 8, 'F');
    pdf.setTextColor(...COLORS.white);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.text('Description', colPositions[0] + 2, yPosition + 6);
    pdf.text('Qty', colPositions[1] + 2, yPosition + 6);
    pdf.text('Rate', colPositions[2] + 2, yPosition + 6);
    pdf.text('Amount', colPositions[3] + 2, yPosition + 6);
    pdf.text('Total', colPositions[4] + 2, yPosition + 6);
    yPosition += 8;

    // Table rows
    pdf.setTextColor(...COLORS.black);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    
    for (let index = 0; index < data.items.length; index++) {
      const item = data.items[index];
      if (yPosition > pageHeight - 60) {
        pdf.addPage();
        yPosition = 20;
      }
      
      // Alternate row colors
      if (index % 2 === 0) {
        pdf.setFillColor(...COLORS.lightGray);
        pdf.rect(margin, yPosition, contentWidth, 8, 'F');
      }
      
      pdf.text(item.description, colPositions[0] + 2, yPosition + 6);
      pdf.text(item.quantity.toString(), colPositions[1] + 2, yPosition + 6);
      await addRupeeSymbol(colPositions[2] + 2, yPosition + 4, 3);
      pdf.text(fmtINR(item.rate), colPositions[2] + 6, yPosition + 6);
      await addRupeeSymbol(colPositions[3] + 2, yPosition + 4, 3);
      pdf.text(fmtINR(item.amount), colPositions[3] + 6, yPosition + 6);
      await addRupeeSymbol(colPositions[4] + 2, yPosition + 4, 3);
      pdf.text(fmtINR(item.amount), colPositions[4] + 6, yPosition + 6);
      yPosition += 8;
    }

    yPosition += 10;

       // Summary Section (no overlap, consistent spacing)
       pdf.setFillColor(...COLORS.lightGray);
       pdf.rect(margin, yPosition, contentWidth, 8, 'F');
       pdf.setTextColor(...COLORS.darkBlue);
       pdf.setFont('helvetica', 'bold');
       pdf.setFontSize(12);
       pdf.text('INVOICE SUMMARY', margin + 5, yPosition + 6);
       yPosition += 14;
   
       // Label/value rows
       const rowGap = 6;
       const summaryLabelX = margin;
       const summaryValueX = pageWidth - margin;
   
       pdf.setTextColor(...COLORS.black);
       pdf.setFont('helvetica', 'normal');
       pdf.setFontSize(11);
   
       const summaryRows = [
         { label: 'Gross Total :', value: fmtINR(grossTotal) },
         { label: 'Less: Adjustment for advance', value: fmtINR(data.advanceAmount) },
         { label: 'Net Subtotal', value: fmtINR(netSubtotal) },
         { label: `GST @${data.gstRate}%`, value: fmtINR(gstAmount) },
         { label: `TDS @${data.tdsRate}%`, value: fmtINR(tdsAmount) },
       ];
       for (const r of summaryRows) {
        if (yPosition > pageHeight - 50) {
          pdf.addPage();
          yPosition = margin;
        }
      
        pdf.text(r.label, summaryLabelX, yPosition);
      
        // Compute width of value text
        const valueText = fmtINR(parseFloat(r.value.replace(/[₹,]/g, '')));
        const textWidth = pdf.getTextWidth(valueText);
      
        // Position text aligned to right
        const textX = summaryValueX;
        pdf.text(valueText, textX, yPosition, { align: 'right' });
      
        // Place rupee symbol just before the number (add 2px spacing)
        const rupeeX = textX - textWidth - 4;
        await addRupeeSymbol(rupeeX, yPosition - 3, 4);
      
        yPosition += rowGap;
      }
      
   
       // TOTAL PAYABLE bar
if (yPosition > pageHeight - 40) {
  pdf.addPage();
  yPosition = margin;
}
yPosition += 4;
const barHeight = 16;

pdf.setFillColor(...COLORS.primaryBlue);
pdf.rect(margin, yPosition, contentWidth, barHeight, 'F');
pdf.setTextColor(...COLORS.white);
pdf.setFont('helvetica', 'bold');

// Label
pdf.setFontSize(12);
const payableTextY = yPosition + 10; // vertically centered
pdf.text('TOTAL PAYABLE:', margin + 6, payableTextY);

// Value
pdf.setFontSize(13);
const totalText = fmtINR(totalPayable);

// Compute width of total amount
const totalWidth = pdf.getTextWidth(totalText);
const textX = pageWidth - margin;
pdf.text(totalText, textX, payableTextY, { align: 'right' });

// Place rupee symbol before the number with spacing
const rupeeX = textX - totalWidth - 6;
await addRupeeSymbol(rupeeX, payableTextY - 4, 4);

yPosition += barHeight + 10;

       // PAYMENT METHOD header
       pdf.setFillColor(...COLORS.primaryBlue);
       pdf.rect(margin, yPosition, 70, 8, 'F');
       pdf.setTextColor(...COLORS.white);
       pdf.setFontSize(11);
       pdf.text('PAYMENT METHOD:', margin + 4, yPosition + 6);
       yPosition += 12;
   
       // Left column: Payment details (aligned labels/values), Right column: Terms
       const colGap = 10;
       const leftW = (contentWidth - colGap) * 0.5;
       const rightW = (contentWidth - colGap) * 0.5;
       const leftX = margin;
       const rightX = margin + leftW + colGap;
   
       // Payment lines (left)
       pdf.setTextColor(...COLORS.black);
       pdf.setFont('helvetica', 'normal');
       pdf.setFontSize(10);

       const payLabelX = leftX + 4;
       const payValueX = leftX + 48; // fixed value column for alignment
       const paymentRows: Array<[string, string]> = [
         ['Bank Name', data.bankName],
         ['Name', data.accountHolder],
         ['Account Number', data.accountNumber],
         ['IFSC Code', `${data.ifscCode}, Branch: ${data.branch}`],
       ];

       let leftY = yPosition;
       paymentRows.forEach(([label, value]) => {
         if (leftY > pageHeight - 40) {
           pdf.addPage();
           leftY = margin;
         }
         pdf.setFont('helvetica', 'bold');
         pdf.text(`${label}`, payLabelX, leftY);
         pdf.setFont('helvetica', 'normal');
         pdf.text(':', payValueX - 3, leftY);
         // Wrap value within left column width
         const maxValueWidth = (leftX + leftW - 6) - payValueX;
         const wrappedVal = pdf.splitTextToSize(value, maxValueWidth);
         pdf.text(String(wrappedVal[0] || ''), payValueX, leftY);
         let addY = 0;
         for (let i = 1; i < wrappedVal.length; i++) {
           addY += 6;
           pdf.text(String(wrappedVal[i]), payValueX, leftY + addY);
         }
         leftY += 7 + addY;
       });
   
      // Terms and conditions (right)
      let rightY = yPosition;
      if (rightY > pageHeight - 50) {
        pdf.addPage();
        rightY = margin;
      }
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(...COLORS.darkBlue);
      pdf.setFontSize(11);
      pdf.text('TERM AND CONDITIONS:', rightX, rightY);
      rightY += 8;
  
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(...COLORS.black);
      pdf.setFontSize(10);
      const terms = [
        'Please send payment within 30 days of receiving this invoice. There will be 10% interest charge per month on late invoice.',
        
      ].join(' ');
      const wrapped = pdf.splitTextToSize(terms, rightW - 6);
      pdf.text(wrapped, rightX, rightY);
  
      // Move yPosition below whichever column is longer
      const leftBottom = leftY;
      const rightBottom = rightY + (wrapped.length * 5);
      yPosition = Math.max(leftBottom, rightBottom) + 10;

      // Status stamp image just below the terms block (varies by status)
      if (data.printLogStatus) {
        const status = data.printLogStatus.toLowerCase();
        let assetName: string | null = null;
        if (status === 'pending') assetName = '../assets/image3.png';
        else if (status === 'completed') assetName = '../assets/image2.png';
        else if (status === 'approved') assetName = '../assets/image4.png';
        else if (status === 'rejected') assetName = '../assets/image.png';

        if (assetName) {
          try {
            // Remove previous below-terms placement; no-op
          } catch {}
        }
      }
    // Notes
    if (data.notes) {
      pdf.setFillColor(...COLORS.lightGray);
      pdf.rect(margin, yPosition, contentWidth, 8, 'F');
      pdf.setTextColor(...COLORS.darkBlue);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(12);
      pdf.text('THANK YOU FOR YOUR BUSINESS WITH US!', margin + 5, yPosition + 6);
      
      yPosition += 15;

     
    }

    // Footer
    const footerY = pageHeight - 15;
    pdf.setDrawColor(...COLORS.primaryBlue);
    pdf.setLineWidth(1);
    pdf.line(margin, footerY - 5, pageWidth - margin, footerY - 5);

    pdf.setTextColor(...COLORS.gray);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text('+ 91 9108191003 ,1 st Floor, MSR Tech Park, Novel Office, Marathahalli, Bangalore, Karnataka, 560036', margin, footerY);
    pdf.text(`Generated on: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, pageWidth - margin - 40, footerY);

    // Save the PDF
    const fileName = `Invoice_${data.invoiceNumber}_${statusText}.pdf`;
    pdf.save(fileName);
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF. Please try again.');
  }
};
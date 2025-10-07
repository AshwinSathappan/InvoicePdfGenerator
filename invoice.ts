import Handlebars from "handlebars";
import puppeteer from "puppeteer";
import QRCode from "qrcode";
import fs from "fs/promises";
import path from "path";
import invoiceSample from "./invoice-sample.json";
import { api } from "encore.dev/api";

export async function serveInvoicePdf() {
    const data = {
        ...invoiceSample,
        qrCode : await QRCode.toDataURL(invoiceSample.validationLink),
    }

    const templatePath = path.join(process.cwd(), "templates", "invoice.hbs");
    const html = Handlebars.compile(await fs.readFile(templatePath, "utf8"))(data);
    
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil : "networkidle0" });
    const pdfBuffer = await page.pdf({ format : "A4" , printBackground : true });
    await browser.close();

    console.log("PDF Base64 preview:", Buffer.from(pdfBuffer).toString("base64").substring(0, 100));
    console.log("Compiled HTML : ", html);
    if (!pdfBuffer || pdfBuffer.length === 0) {
        console.error("PDF generation failed or empty.");
    }
    
    return {
        statusCode: 200,
        body: JSON.stringify({
            base64: Buffer.from(pdfBuffer).toString("base64"),
        }),
        headers: {
            "Content-Type": "application/json",
        },
    };

    
}


export const serviceEndpointPdf  = api(
    {
        method: "GET",
        path: "/download-invoice-pdf"
    },
    serveInvoicePdf
);


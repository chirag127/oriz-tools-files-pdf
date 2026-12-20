// Site metadata, tool catalogue, HowTo steps, and FAQs for all 5 PDF tools.

export interface NavItem {
  readonly label: string;
  readonly href: string;
}

export interface HowToStep {
  readonly title: string;
  readonly text: string;
}

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

export interface PdfToolDef {
  readonly slug:
    | 'merge'
    | 'split'
    | 'compress'
    | 'pdf-to-images'
    | 'images-to-pdf'
    | 'rotate'
    | 'delete-pages'
    | 'extract-pages'
    | 'reorder'
    | 'page-numbers'
    | 'watermark'
    | 'protect'
    | 'unlock'
    | 'sign'
    | 'metadata'
    | 'pdf-to-text';
  readonly name: string;
  readonly shortName: string;
  readonly tagline: string;
  readonly description: string;
  readonly href: string;
  readonly icon:
    | 'layers'
    | 'scissors'
    | 'minimize'
    | 'image'
    | 'file-plus'
    | 'rotate'
    | 'trash'
    | 'file-output'
    | 'arrow-up-down'
    | 'hash'
    | 'stamp'
    | 'lock'
    | 'lock-open'
    | 'signature'
    | 'tags'
    | 'file-text';
  readonly badge: string;
  readonly howToTitle: string;
  readonly steps: readonly HowToStep[];
  readonly faqs: readonly FaqItem[];
}

export const SITE = {
  name: 'Oriz PDF',
  brand: 'Oriz',
  url: 'https://oriz.in',
  basePath: '/tools/files/pdf',
  locale: 'en_IN',
  tagline: 'Free browser-only PDF tools. Files never leave your device.',
  defaultOgImage: '/tools/files/pdf/og-default.png',
} as const;

export const PDF_TOOLS: readonly PdfToolDef[] = [
  {
    slug: 'merge',
    name: 'Merge PDF',
    shortName: 'Merge',
    tagline: 'Combine multiple PDF files into one document in any order.',
    description:
      'Merge two or more PDF files into a single PDF directly in your browser. Reorder files, check page counts, and download immediately with zero server uploads.',
    href: '/tools/files/pdf/merge/',
    icon: 'layers',
    badge: 'Client-side',
    howToTitle: 'How to merge PDF files in your browser',
    steps: [
      {
        title: 'Add your PDF files',
        text: 'Select two or more PDF documents using the file picker or drag and drop them into the upload area. You can add files in multiple batches.',
      },
      {
        title: 'Arrange the file order',
        text: 'Use the Move up and Move down buttons to place documents in the exact sequence you want, or remove any file you added by mistake.',
      },
      {
        title: 'Set the file name and merge',
        text: 'Optionally customize the output file name, then select Merge PDFs. Your browser combines every page locally and starts the download.',
      },
    ],
    faqs: [
      {
        question: 'Are my PDF files uploaded to a server when merging?',
        answer:
          'No. All reading, page copying, and PDF generation run inside your browser tab using JavaScript. Your documents never leave your device.',
      },
      {
        question: 'Is there a file count or page limit?',
        answer:
          'There is no artificial server cap. Practical limits depend only on your device memory; most browsers handle dozens of PDFs totaling tens of megabytes smoothly.',
      },
      {
        question: 'Does merging keep text searchable and links intact?',
        answer:
          'Yes. Pages are copied directly at the PDF object level rather than rasterized, so selectable text, vector graphics, and page sizes are preserved.',
      },
      {
        question: 'What if one of my PDFs is password protected?',
        answer:
          'Encrypted PDFs cannot be merged until the password is removed. Unlock the file in your PDF viewer first, then add the unlocked copy here.',
      },
    ],
  },
  {
    slug: 'split',
    name: 'Split PDF',
    shortName: 'Split',
    tagline: 'Extract page ranges, split every page, or divide into equal chunks.',
    description:
      'Split a PDF into separate documents by custom page ranges, single pages, or fixed page chunks. Download individual PDFs or grab everything in one ZIP file.',
    href: '/tools/files/pdf/split/',
    icon: 'scissors',
    badge: 'ZIP supported',
    howToTitle: 'How to split a PDF into separate files',
    steps: [
      {
        title: 'Choose a PDF document',
        text: 'Pick or drop a PDF file. The tool reads its total page count immediately in your browser without uploading anything.',
      },
      {
        title: 'Pick a split mode',
        text: 'Choose Custom ranges (for example 1-3, 5, 8-), Every page (one file per page), or Every N pages to divide the file into equal sections.',
      },
      {
        title: 'Download individual files or a ZIP archive',
        text: 'Select Split PDF to generate the files locally, then download any part on its own or save all parts together in one ZIP download.',
      },
    ],
    faqs: [
      {
        question: 'How do custom page ranges work?',
        answer:
          'Separate output files with commas. For example, "1-3, 5, 8-" produces three PDFs: pages 1 to 3, page 5 alone, and page 8 through the final page.',
      },
      {
        question: 'Can I download all split PDFs at once?',
        answer:
          'Yes. When splitting creates two or more files, a Download all as ZIP button bundles every split PDF locally in your browser.',
      },
      {
        question: 'Does splitting lower image or text quality?',
        answer:
          'No. Pages are copied losslessly from the source document, keeping the original fonts, vector drawings, and embedded images unchanged.',
      },
      {
        question: 'Does Split PDF work offline?',
        answer:
          'Yes. Once you visit Oriz PDF, the Progressive Web App caches the page and core scripts so you can split files even without an internet connection.',
      },
    ],
  },
  {
    slug: 'compress',
    name: 'Compress PDF',
    shortName: 'Compress',
    tagline: 'Shrink PDF size with lossless cleanup or strong image re-compression.',
    description:
      'Reduce PDF file size directly in your browser. Choose lossless object-stream optimization to keep crisp text, or strong compression for heavy scanned PDFs.',
    href: '/tools/files/pdf/compress/',
    icon: 'minimize',
    badge: '2 modes',
    howToTitle: 'How to compress a PDF without uploading it',
    steps: [
      {
        title: 'Select the PDF you want to shrink',
        text: 'Drop or choose a PDF document. Its original file size and page count are read locally in your browser.',
      },
      {
        title: 'Choose lossless or strong compression',
        text: 'Use Lossless optimize to rewrite object streams and strip metadata while keeping text selectable. Use Strong (scanned PDFs) to re-encode pages as compact JPEG images.',
      },
      {
        title: 'Compare sizes and download',
        text: 'Run Compress PDF to see the exact before and after size and percentage saved, then save the compressed file to your device.',
      },
    ],
    faqs: [
      {
        question: 'When should I use Lossless vs Strong compression?',
        answer:
          'Use Lossless optimize for text-heavy PDFs, forms, and invoices where you want searchable text and crisp vectors. Use Strong compression for large scanned PDFs or photo decks where embedded images dominate the file size.',
      },
      {
        question: 'Why did Lossless mode only save a small percentage on my scan?',
        answer:
          'Scanned PDFs are mostly already-compressed page images, so lossless structural cleanup cannot shrink them much. Switch to Strong compression and adjust the quality preset for major size reductions.',
      },
      {
        question: 'Does removing metadata break my document?',
        answer:
          'No. Stripping metadata only clears optional fields like Title, Author, Subject, Keywords, and Creator while leaving visible page content untouched.',
      },
      {
        question: 'What if the compressed file is larger than the original?',
        answer:
          'Already-optimized PDFs can occasionally grow slightly when rewritten. The result card always shows the exact byte difference so you never save a larger file by accident.',
      },
    ],
  },
  {
    slug: 'pdf-to-images',
    name: 'PDF to Images',
    shortName: 'PDF to Images',
    tagline: 'Render PDF pages to PNG, JPEG, or WebP images at up to 2x scale.',
    description:
      'Convert every page or selected ranges of a PDF into high-resolution PNG, JPEG, or WebP images in your browser. Preview thumbnails and download individually or as a ZIP.',
    href: '/tools/files/pdf/pdf-to-images/',
    icon: 'image',
    badge: 'PNG / JPG / WebP',
    howToTitle: 'How to convert a PDF to images',
    steps: [
      {
        title: 'Open your PDF file',
        text: 'Select or drag a PDF into the tool. The page count is detected automatically on your device.',
      },
      {
        title: 'Pick image format, scale, and pages',
        text: 'Choose PNG for sharp diagrams and text, or JPEG and WebP for smaller photo files. Pick 1x, 1.5x, or 2x scale and optionally enter specific pages such as 1-3, 5.',
      },
      {
        title: 'Render and save images',
        text: 'Select Convert to images. Preview every rendered page, download single images, or grab the whole set in one ZIP archive.',
      },
    ],
    faqs: [
      {
        question: 'Which format should I choose: PNG, JPEG, or WebP?',
        answer:
          'Pick PNG for screenshots, charts, slides, and sharp text. Pick JPEG for maximum compatibility with smaller file sizes, or WebP for the smallest modern web images.',
      },
      {
        question: 'What resolution does 2x scale produce?',
        answer:
          'Standard PDF points render at 72 DPI at 1x scale. Choosing 1.5x renders at 108 DPI for clean screen reading, and 2x renders at 144 DPI for sharp zoom and sharing.',
      },
      {
        question: 'Can I convert only specific pages instead of the whole PDF?',
        answer:
          'Yes. Enter ranges like "1, 4-6" in the Pages to convert field, or leave it blank to render every page.',
      },
      {
        question: 'Does PDF to Images send pages to an external renderer?',
        answer:
          'No. Pages are drawn onto an HTML canvas in your own browser using Mozilla PDF.js (Apache-2.0).',
      },
    ],
  },
  {
    slug: 'images-to-pdf',
    name: 'Images to PDF',
    shortName: 'Images to PDF',
    tagline: 'Turn JPG, PNG, and WebP photos or scans into one clean PDF.',
    description:
      'Convert JPG, PNG, and WebP images into a single PDF document right in your browser. Reorder images, pick A4, Letter, or Fit-to-Image sizing, and set page margins.',
    href: '/tools/files/pdf/images-to-pdf/',
    icon: 'file-plus',
    badge: 'A4 / Letter / Fit',
    howToTitle: 'How to turn images into a single PDF',
    steps: [
      {
        title: 'Add your photos or scans',
        text: 'Select or drop one or more JPEG, PNG, or WebP images. Thumbnails appear immediately so you can check each image.',
      },
      {
        title: 'Order images and choose page layout',
        text: 'Move images up or down into the order you want, then pick A4 Portrait, A4 Landscape, US Letter, or Fit to image along with your preferred margin.',
      },
      {
        title: 'Build and download the PDF',
        text: 'Optionally enter a custom file name, select Create PDF, and save the finished document straight from your browser.',
      },
    ],
    faqs: [
      {
        question: 'Which image formats are supported?',
        answer:
          'JPEG and PNG files are embedded directly without re-encoding. WebP and other browser-readable images are converted cleanly to PNG in memory before embedding.',
      },
      {
        question: 'What is the difference between A4 and Fit to image?',
        answer:
          'A4 and US Letter place every image centered on a uniform print page with your chosen margin. Fit to image sizes each PDF page to match the exact dimensions of its image with no extra border.',
      },
      {
        question: 'Will my photos lose quality?',
        answer:
          'Original JPEG and PNG bytes are embedded directly into the PDF without recompression, preserving the quality of your source files.',
      },
      {
        question: 'Are my photos stored anywhere online?',
        answer:
          'Never. Images stay in your browser tab memory and are cleared as soon as you reset the list or close the tab.',
      },
    ],
  },
  {
    slug: 'rotate',
    name: 'Rotate PDF',
    shortName: 'Rotate',
    tagline: 'Turn all pages or chosen pages by 90 or 180 degrees.',
    description:
      'Rotate PDF pages by 90, 180 or 270 degrees in your browser. Rotate every page or only the pages you choose, then download at once.',
    href: '/tools/files/pdf/rotate/',
    icon: 'rotate',
    badge: 'New',
    howToTitle: 'How to rotate PDF pages in your browser',
    steps: [
      {
        title: 'Choose a PDF',
        text: 'Pick or drop one PDF file.',
      },
      {
        title: 'Pick the angle and pages',
        text: 'Choose 90, 180 or 270 degrees. Leave pages blank to rotate all.',
      },
      {
        title: 'Download',
        text: 'Select Rotate PDF and the new file downloads.',
      },
    ],
    faqs: [
      {
        question: 'Is my PDF uploaded when I use Rotate PDF?',
        answer: 'No. The PDF is read and changed inside your browser tab. It never leaves your device.',
      },
      {
        question: 'Does Rotate PDF lower quality?',
        answer: 'No. Pages are kept as they are. Text stays selectable and images are not re-encoded.',
      },
      {
        question: 'Is Rotate PDF free?',
        answer: 'Yes. It is free with no sign-up, no watermark from us and no daily limit.',
      },
    ],
  },
  {
    slug: 'delete-pages',
    name: 'Delete PDF pages',
    shortName: 'Delete pages',
    tagline: 'Remove the pages you do not need from a PDF.',
    description:
      'Delete one or more pages from a PDF in your browser. Enter page numbers or ranges and download a clean copy with no upload.',
    href: '/tools/files/pdf/delete-pages/',
    icon: 'trash',
    badge: 'New',
    howToTitle: 'How to delete pages from a PDF in your browser',
    steps: [
      {
        title: 'Choose a PDF',
        text: 'Pick or drop one PDF file.',
      },
      {
        title: 'Enter pages to delete',
        text: 'Type pages such as 2, 5-7.',
      },
      {
        title: 'Download',
        text: 'Select Delete pages and the new file downloads.',
      },
    ],
    faqs: [
      {
        question: 'Is my PDF uploaded when I use Delete PDF pages?',
        answer: 'No. The PDF is read and changed inside your browser tab. It never leaves your device.',
      },
      {
        question: 'Does Delete PDF pages lower quality?',
        answer: 'No. Pages are kept as they are. Text stays selectable and images are not re-encoded.',
      },
      {
        question: 'Is Delete PDF pages free?',
        answer: 'Yes. It is free with no sign-up, no watermark from us and no daily limit.',
      },
    ],
  },
  {
    slug: 'extract-pages',
    name: 'Extract PDF pages',
    shortName: 'Extract pages',
    tagline: 'Pull chosen pages out into a new PDF.',
    description:
      'Extract selected pages from a PDF into a new document in your browser. Keep any pages or ranges and download them as one file.',
    href: '/tools/files/pdf/extract-pages/',
    icon: 'file-output',
    badge: 'New',
    howToTitle: 'How to extract pages from a PDF in your browser',
    steps: [
      {
        title: 'Choose a PDF',
        text: 'Pick or drop one PDF file.',
      },
      {
        title: 'Enter pages to keep',
        text: 'Type pages such as 1-3, 6.',
      },
      {
        title: 'Download',
        text: 'Select Extract pages and the new file downloads.',
      },
    ],
    faqs: [
      {
        question: 'Is my PDF uploaded when I use Extract PDF pages?',
        answer: 'No. The PDF is read and changed inside your browser tab. It never leaves your device.',
      },
      {
        question: 'Does Extract PDF pages lower quality?',
        answer: 'No. Pages are kept as they are. Text stays selectable and images are not re-encoded.',
      },
      {
        question: 'Is Extract PDF pages free?',
        answer: 'Yes. It is free with no sign-up, no watermark from us and no daily limit.',
      },
    ],
  },
  {
    slug: 'reorder',
    name: 'Reorder PDF pages',
    shortName: 'Reorder',
    tagline: 'Put PDF pages in any new order.',
    description:
      'Reorder the pages of a PDF in your browser. Type the new page order, such as 3, 1, 2, and download the rearranged file.',
    href: '/tools/files/pdf/reorder/',
    icon: 'arrow-up-down',
    badge: 'New',
    howToTitle: 'How to reorder PDF pages in your browser',
    steps: [
      {
        title: 'Choose a PDF',
        text: 'Pick or drop one PDF file.',
      },
      {
        title: 'Type the new order',
        text: 'The box starts with the pages reversed. Edit it to any order.',
      },
      {
        title: 'Download',
        text: 'Select Reorder pages and the new file downloads.',
      },
    ],
    faqs: [
      {
        question: 'Is my PDF uploaded when I use Reorder PDF pages?',
        answer: 'No. The PDF is read and changed inside your browser tab. It never leaves your device.',
      },
      {
        question: 'Does Reorder PDF pages lower quality?',
        answer: 'No. Pages are kept as they are. Text stays selectable and images are not re-encoded.',
      },
      {
        question: 'Is Reorder PDF pages free?',
        answer: 'Yes. It is free with no sign-up, no watermark from us and no daily limit.',
      },
    ],
  },
  {
    slug: 'page-numbers',
    name: 'Add page numbers',
    shortName: 'Page numbers',
    tagline: 'Stamp "1 / 10" style numbers on every page.',
    description:
      'Add page numbers to a PDF in your browser. Choose bottom center, bottom right or top right and download the numbered file.',
    href: '/tools/files/pdf/page-numbers/',
    icon: 'hash',
    badge: 'New',
    howToTitle: 'How to add page numbers to a PDF in your browser',
    steps: [
      {
        title: 'Choose a PDF',
        text: 'Pick or drop one PDF file.',
      },
      {
        title: 'Pick a position',
        text: 'Choose where the number goes on each page.',
      },
      {
        title: 'Download',
        text: 'Select Add page numbers and the new file downloads.',
      },
    ],
    faqs: [
      {
        question: 'Is my PDF uploaded when I use Add page numbers?',
        answer: 'No. The PDF is read and changed inside your browser tab. It never leaves your device.',
      },
      {
        question: 'Does Add page numbers lower quality?',
        answer: 'No. Pages are kept as they are. Text stays selectable and images are not re-encoded.',
      },
      {
        question: 'Is Add page numbers free?',
        answer: 'Yes. It is free with no sign-up, no watermark from us and no daily limit.',
      },
    ],
  },
  {
    slug: 'watermark',
    name: 'Watermark PDF',
    shortName: 'Watermark',
    tagline: 'Stamp diagonal text such as CONFIDENTIAL on every page.',
    description:
      'Add a text watermark to every page of a PDF in your browser. Type your text and download the watermarked file with no upload.',
    href: '/tools/files/pdf/watermark/',
    icon: 'stamp',
    badge: 'New',
    howToTitle: 'How to watermark a PDF in your browser',
    steps: [
      {
        title: 'Choose a PDF',
        text: 'Pick or drop one PDF file.',
      },
      {
        title: 'Type the watermark',
        text: 'Enter text such as CONFIDENTIAL or DRAFT.',
      },
      {
        title: 'Download',
        text: 'Select Add watermark and the new file downloads.',
      },
    ],
    faqs: [
      {
        question: 'Is my PDF uploaded when I use Watermark PDF?',
        answer: 'No. The PDF is read and changed inside your browser tab. It never leaves your device.',
      },
      {
        question: 'Does Watermark PDF lower quality?',
        answer: 'No. Pages are kept as they are. Text stays selectable and images are not re-encoded.',
      },
      {
        question: 'Is Watermark PDF free?',
        answer: 'Yes. It is free with no sign-up, no watermark from us and no daily limit.',
      },
    ],
  },
  {
    slug: 'protect',
    name: 'Protect PDF',
    shortName: 'Protect',
    tagline: 'Lock a PDF with a password using AES-256 encryption.',
    description:
      'Add a password to a PDF in your browser. The file is encrypted with AES-256 on your device, so the password and the document are never sent anywhere.',
    href: '/tools/files/pdf/protect/',
    icon: 'lock',
    badge: 'New',
    howToTitle: 'How to password protect a PDF in your browser',
    steps: [
      {
        title: 'Choose a PDF',
        text: 'Pick or drop one PDF file.',
      },
      {
        title: 'Set a password',
        text: 'Type a password and type it again to confirm it.',
      },
      {
        title: 'Download',
        text: 'Select Protect PDF and the locked file downloads.',
      },
    ],
    faqs: [
      {
        question: 'Is my PDF uploaded when I use Protect PDF?',
        answer: 'No. The PDF is read and changed inside your browser tab. It never leaves your device.',
      },
      {
        question: 'What encryption does Protect PDF use?',
        answer:
          'It uses AES-256, the strongest method in the PDF standard. Any current PDF reader asks for the password to open the file.',
      },
      {
        question: 'What if I forget the password?',
        answer:
          'The password cannot be recovered. We never see it. Keep a copy of the password in a safe place.',
      },
      {
        question: 'Can I use the same password to unlock it later?',
        answer: 'Yes. Use the Unlock PDF tool with the same password to remove it.',
      },
      {
        question: 'Is Protect PDF free?',
        answer: 'Yes. It is free with no sign-up, no watermark from us and no daily limit.',
      },
    ],
  },
  {
    slug: 'unlock',
    name: 'Unlock PDF',
    shortName: 'Unlock',
    tagline: 'Remove the password from a PDF when you know it.',
    description:
      'Unlock a password protected PDF in your browser. Enter the password you know and download a copy that opens without one.',
    href: '/tools/files/pdf/unlock/',
    icon: 'lock-open',
    badge: 'New',
    howToTitle: 'How to remove a password from a PDF in your browser',
    steps: [
      {
        title: 'Choose a PDF',
        text: 'Pick or drop the password protected PDF.',
      },
      {
        title: 'Enter the password',
        text: 'Type the password that opens the file.',
      },
      {
        title: 'Download',
        text: 'Select Unlock PDF and the file without a password downloads.',
      },
    ],
    faqs: [
      {
        question: 'Is my PDF uploaded when I use Unlock PDF?',
        answer: 'No. The PDF is read and changed inside your browser tab. It never leaves your device.',
      },
      {
        question: 'Can Unlock PDF crack a password I do not know?',
        answer:
          'No. You must enter the correct password. The tool only removes a password that you already have.',
      },
      {
        question: 'Does Unlock PDF change my pages?',
        answer: 'No. Pages are copied as they are. Text stays selectable and images are not re-encoded.',
      },
      {
        question: 'Why does it say the password is wrong?',
        answer: 'The password is case sensitive. Check for extra spaces and try again.',
      },
      {
        question: 'Is Unlock PDF free?',
        answer: 'Yes. It is free with no sign-up, no watermark from us and no daily limit.',
      },
    ],
  },
  {
    slug: 'sign',
    name: 'Sign PDF',
    shortName: 'Sign',
    tagline: 'Place your typed name or signature image on a PDF.',
    description:
      'Sign a PDF in your browser. Type your name or add a picture of your signature, pick the page and corner, and download the signed copy.',
    href: '/tools/files/pdf/sign/',
    icon: 'signature',
    badge: 'New',
    howToTitle: 'How to sign a PDF in your browser',
    steps: [
      {
        title: 'Choose a PDF',
        text: 'Pick or drop one PDF file.',
      },
      {
        title: 'Add your signature',
        text: 'Type your name or choose a PNG or JPG picture of your signature. Pick the pages and the corner.',
      },
      {
        title: 'Download',
        text: 'Select Sign PDF and the signed file downloads.',
      },
    ],
    faqs: [
      {
        question: 'Is my PDF uploaded when I use Sign PDF?',
        answer: 'No. The PDF is read and changed inside your browser tab. It never leaves your device.',
      },
      {
        question: 'Is this a digital signature with a certificate?',
        answer:
          'No. It places a visible mark on the page, like signing on paper. It does not add a certificate or prove who signed.',
      },
      {
        question: 'Which pages get signed?',
        answer: 'Leave the pages box blank to sign the last page, or enter pages such as 1, 3-4.',
      },
      {
        question: 'Can I use a photo of my handwriting?',
        answer:
          'Yes. Use a PNG with a clear background or a JPG on white paper, and it is placed as a small image.',
      },
      {
        question: 'Is Sign PDF free?',
        answer: 'Yes. It is free with no sign-up, no watermark from us and no daily limit.',
      },
    ],
  },
  {
    slug: 'metadata',
    name: 'Edit PDF metadata',
    shortName: 'Metadata',
    tagline: 'View and change the title, author, subject and keywords.',
    description:
      'Edit the title, author, subject, keywords, creator and producer of a PDF in your browser. Clear private fields before you share a file.',
    href: '/tools/files/pdf/metadata/',
    icon: 'tags',
    badge: 'New',
    howToTitle: 'How to edit PDF metadata in your browser',
    steps: [
      {
        title: 'Choose a PDF',
        text: 'Pick or drop one PDF file. Its current fields appear.',
      },
      {
        title: 'Edit the fields',
        text: 'Change any field, or clear it to remove it.',
      },
      {
        title: 'Download',
        text: 'Select Save metadata and the updated file downloads.',
      },
    ],
    faqs: [
      {
        question: 'Is my PDF uploaded when I use Edit PDF metadata?',
        answer: 'No. The PDF is read and changed inside your browser tab. It never leaves your device.',
      },
      {
        question: 'What is PDF metadata?',
        answer:
          'It is the hidden information stored in a PDF, such as the title, author, subject, keywords and the program that made it.',
      },
      {
        question: 'Can I remove my name from a PDF?',
        answer: 'Yes. Clear the Author and Creator fields and save. Page content is not changed.',
      },
      {
        question: 'Does Edit PDF metadata change the pages?',
        answer: 'No. Only the info fields change. Text stays selectable and images are not re-encoded.',
      },
      {
        question: 'Is Edit PDF metadata free?',
        answer: 'Yes. It is free with no sign-up, no watermark from us and no daily limit.',
      },
    ],
  },
  {
    slug: 'pdf-to-text',
    name: 'PDF to text',
    shortName: 'PDF to text',
    tagline: 'Pull the text out of a PDF and copy it or save a .txt file.',
    description:
      'Convert a PDF to plain text in your browser. Copy the text or download a .txt file. Works on PDFs that have a text layer, with no upload.',
    href: '/tools/files/pdf/pdf-to-text/',
    icon: 'file-text',
    badge: 'New',
    howToTitle: 'How to convert a PDF to text in your browser',
    steps: [
      {
        title: 'Choose a PDF',
        text: 'Pick or drop one PDF file. Enter the password if it has one.',
      },
      {
        title: 'Extract the text',
        text: 'Select Extract text. The text of every page appears below.',
      },
      {
        title: 'Copy or download',
        text: 'Copy the text, or download it as a .txt file.',
      },
    ],
    faqs: [
      {
        question: 'Is my PDF uploaded when I use PDF to text?',
        answer: 'No. The PDF is read and changed inside your browser tab. It never leaves your device.',
      },
      {
        question: 'Why is the text empty for my scanned PDF?',
        answer:
          'A scan is a picture of a page and has no text layer. This tool reads the text layer only and does not do OCR.',
      },
      {
        question: 'Is the layout kept?',
        answer:
          'The reading order and line breaks are kept as well as the PDF allows. Tables and columns can come out as plain lines.',
      },
      {
        question: 'Does it work on password protected PDFs?',
        answer: 'Yes, if you enter the password. The password stays in your browser.',
      },
      {
        question: 'Is PDF to text free?',
        answer: 'Yes. It is free with no sign-up, no watermark from us and no daily limit.',
      },
    ],
  },
];

export function getPdfTool(slug: PdfToolDef['slug']): PdfToolDef {
  const found = PDF_TOOLS.find((tool) => tool.slug === slug);
  if (!found) {
    throw new Error(`Unknown PDF tool: ${slug}`);
  }
  return found;
}

export function getRelatedTools(slug: PdfToolDef['slug']): readonly PdfToolDef[] {
  return PDF_TOOLS.filter((tool) => tool.slug !== slug);
}

export const TOOL_CATEGORIES = ['Organize', 'Optimize', 'Convert', 'Edit', 'Secure'] as const;
export type ToolCategory = (typeof TOOL_CATEGORIES)[number];

export const TOOL_CATEGORY: Readonly<Record<PdfToolDef['slug'], ToolCategory>> = {
  merge: 'Organize',
  split: 'Organize',
  rotate: 'Organize',
  'delete-pages': 'Organize',
  'extract-pages': 'Organize',
  reorder: 'Organize',
  compress: 'Optimize',
  'pdf-to-images': 'Convert',
  'images-to-pdf': 'Convert',
  'pdf-to-text': 'Convert',
  'page-numbers': 'Edit',
  watermark: 'Edit',
  sign: 'Edit',
  metadata: 'Edit',
  protect: 'Secure',
  unlock: 'Secure',
};

/** Tools grouped by category, in catalogue order. Used by the sidebar and the home page. */
export function getToolGroups(): readonly {
  readonly label: ToolCategory;
  readonly tools: readonly PdfToolDef[];
}[] {
  return TOOL_CATEGORIES.map((label) => ({
    label,
    tools: PDF_TOOLS.filter((tool) => TOOL_CATEGORY[tool.slug] === label),
  })).filter((group) => group.tools.length > 0);
}

export function buildHowToJsonLd(tool: PdfToolDef, pageUrl: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: tool.howToTitle,
    description: tool.description,
    url: pageUrl,
    tool: [
      {
        '@type': 'HowToTool',
        name: `${tool.name} by ${SITE.brand}`,
      },
    ],
    step: tool.steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.title,
      text: step.text,
    })),
  };
}

export function buildFaqJsonLd(faqs: readonly FaqItem[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildSoftwareJsonLd(tool: PdfToolDef, pageUrl: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: `${tool.name} — ${SITE.name}`,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any (Web Browser)',
    url: pageUrl,
    description: tool.description,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };
}

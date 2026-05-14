import Foundation
import PDFKit

let arguments = CommandLine.arguments
guard arguments.count >= 2 else {
  fputs("Usage: extract_pdf_text.swift <pdf-path>\n", stderr)
  exit(1)
}

let path = arguments[1]
let url = URL(fileURLWithPath: path)

guard let document = PDFDocument(url: url) else {
  fputs("NO_DOC\n", stderr)
  exit(2)
}

print("PAGES:\(document.pageCount)")
for index in 0..<document.pageCount {
  let text = document.page(at: index)?.string ?? ""
  let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
  print("---PAGE:\(index + 1)---")
  print(trimmed.isEmpty ? "<EMPTY>" : trimmed)
}

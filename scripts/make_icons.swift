// Renders the extension icons (macOS).
//
//   swift scripts/make_icons.swift path/to/NotoSansJP[wght].ttf icons
//
// The glyph is drawn with Noto Sans JP (SIL Open Font License 1.1), available at
// https://github.com/google/fonts/tree/main/ofl/notosansjp. The font file itself
// is not part of this repository.
import AppKit
import CoreText

let args = CommandLine.arguments
guard args.count >= 2 else {
    print("usage: swift scripts/make_icons.swift <NotoSansJP.ttf> [outDir]")
    exit(1)
}
let fontURL = URL(fileURLWithPath: args[1])
let outDir = args.count > 2 ? args[2] : "icons"

guard let descs = CTFontManagerCreateFontDescriptorsFromURL(fontURL as CFURL) as? [CTFontDescriptor],
      let baseDesc = descs.first else {
    print("could not read font at \(fontURL.path)")
    exit(1)
}

// Variable font: pick the Bold instance (wght = 700).
let wghtTag = 0x7767_6874 // 'wght'
let boldDesc = CTFontDescriptorCreateCopyWithAttributes(
    baseDesc, [kCTFontVariationAttribute: [wghtTag: 700]] as CFDictionary)

for size in [16, 32, 48, 128] {
    let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8,
        samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
        bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)

    let s = CGFloat(size)
    let bg = NSBezierPath(roundedRect: NSRect(x: 0, y: 0, width: s, height: s), xRadius: s * 0.22, yRadius: s * 0.22)
    NSColor(srgbRed: 0.784, green: 0.255, blue: 0.31, alpha: 1).setFill()
    bg.fill()

    let font = CTFontCreateWithFontDescriptor(boldDesc, s * 0.74, nil) as NSFont
    let text = NSAttributedString(string: "カ", attributes: [.font: font, .foregroundColor: NSColor.white])
    let bounds = text.boundingRect(with: NSSize(width: s * 2, height: s * 2), options: [.usesLineFragmentOrigin, .usesDeviceMetrics])
    text.draw(at: NSPoint(x: (s - bounds.width) / 2 - bounds.minX, y: (s - bounds.height) / 2 - bounds.minY))

    NSGraphicsContext.restoreGraphicsState()
    let png = rep.representation(using: .png, properties: [:])!
    try! png.write(to: URL(fileURLWithPath: "\(outDir)/icon\(size).png"))
}
print("icons written to \(outDir) using \(CTFontCopyFullName(CTFontCreateWithFontDescriptor(boldDesc, 12, nil)))")

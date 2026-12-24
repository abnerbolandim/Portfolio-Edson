export const saveContact = (number: string) => {
  const card = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'N:Bolandim;Edson;;;',
    'FN:Edson Bolandim, pedreiro',
    'TITLE:Pedreiro',
    `TEL;TYPE=CELL:+${number}`,
    `URL:${location.origin}`,
    'END:VCARD',
  ].join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([card], { type: 'text/vcard;charset=utf-8' }))
  link.download = 'edson-bolandim.vcf'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 4000)
}

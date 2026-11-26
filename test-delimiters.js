const Docxtemplater = require('docxtemplater');
const PizZip = require('pizzip');
const fs = require('fs');

const zip = new PizZip();
const doc = new Docxtemplater();
console.log("Default delimiters are:", doc.delimiters || "not found in doc object directly");

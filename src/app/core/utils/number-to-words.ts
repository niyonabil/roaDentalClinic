export function numberToFrenchWords(number: number): string {
  if (number === 0) return 'zéro';
  
  const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const tens = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante-dix', 'quatre-vingt', 'quatre-vingt-dix'];

  function convertLess100(n: number): string {
    if (n < 20) return units[n];
    let res = '';
    const ten = Math.floor(n / 10);
    const unit = n % 10;
    
    if (ten === 7 || ten === 9) {
      if (ten === 7) res = 'soixante';
      if (ten === 9) res = 'quatre-vingt';
      
      if (unit === 1 && ten === 7) {
        res += ' et onze';
      } else {
        res += '-' + units[10 + unit];
      }
    } else if (ten === 8) {
      res = 'quatre-vingt' + (unit > 0 ? '-' + units[unit] : 's');
    } else {
      res = tens[ten];
      if (unit === 1) {
        res += ' et un';
      } else if (unit > 0) {
        res += '-' + units[unit];
      }
    }
    return res;
  }

  function convertLess1000(n: number): string {
    if (n < 100) return convertLess100(n);
    const h = Math.floor(n / 100);
    const rem = n % 100;
    let res = '';
    if (h === 1) res = 'cent';
    else res = units[h] + ' cent' + (rem === 0 ? 's' : '');
    
    if (rem > 0) res += ' ' + convertLess100(rem);
    return res;
  }

  const bill = Math.floor(number / 1000000000);
  const mill = Math.floor((number % 1000000000) / 1000000);
  const thou = Math.floor((number % 1000000) / 1000);
  const rem = Math.floor(number % 1000);

  const parts = [];
  if (bill > 0) parts.push(convertLess1000(bill) + ' milliard' + (bill > 1 ? 's' : ''));
  if (mill > 0) parts.push(convertLess1000(mill) + ' million' + (mill > 1 ? 's' : ''));
  if (thou > 0) {
    if (thou === 1) parts.push('mille');
    else parts.push(convertLess1000(thou) + ' mille');
  }
  if (rem > 0) parts.push(convertLess1000(rem));

  let finalStr = parts.join(' ');
  // Handle decimals
  const decimals = Math.round((number - Math.floor(number)) * 100);
  if (decimals > 0) {
    finalStr += ' Dirhams et ' + convertLess100(decimals) + ' Centimes';
  } else {
    finalStr += ' Dirhams';
  }

  // capitalize first letter
  return finalStr.charAt(0).toUpperCase() + finalStr.slice(1);
}

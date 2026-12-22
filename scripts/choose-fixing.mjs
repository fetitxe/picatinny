import assert from 'node:assert/strict';

export async function selectFixing(page,option,prefix='') {
  const family = ['ties','straps'].includes(option)?'passage':
    ['tape','magnet','pinlock'].includes(option)?'recess':'fastener';
  const select = (id,value)=>page.selectOption('#'+prefix+id,value);
  await select('family',family);
  await select('variant',option==='amps'?'holes':option);
  if (family==='fastener') {
    await select('new-metric','M4');
    if (option!=='slots') await select('new-pattern',option==='amps'?'amps':'byCountPattern');
  }
  if (await page.isVisible('#'+prefix+'new-angle')) await select('new-angle','0');
}

export async function addFixing(page,option,prefix='') {
  await selectFixing(page,option,prefix);
  const selector = '#'+prefix+'addFixing';
  assert(await page.isEnabled(selector),option+' · '+await page.textContent('#'+prefix+'fixReason'));
  await page.click(selector);
}

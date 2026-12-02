'use strict';

/**
 * สร้าง data/areas.csv (จังหวัด → อำเภอ/เขต → ตำบล/แขวง พร้อมรหัสราชการ)
 * จากชุดข้อมูล thailand-geography-json (สัญญาอนุญาต MIT)
 *   https://github.com/thailand-geography-data/thailand-geography-json
 *
 * วิธีใช้: node scripts/build-areas.js
 * ไฟล์ผลลัพธ์ถูก commit ไว้แล้ว จึงไม่จำเป็นต้องรันซ้ำ ยกเว้นต้องการอัปเดตข้อมูล
 */

const fs = require('node:fs');
const path = require('node:path');

const BASE = 'https://raw.githubusercontent.com/thailand-geography-data/thailand-geography-json/main/src';
const OUT = path.join(__dirname, '..', 'data', 'areas.csv');

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

async function json(name) {
  const response = await fetch(`${BASE}/${name}`);
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  return response.json();
}

async function main() {
  const [provinces, districts, subdistricts] = await Promise.all([
    json('provinces.json'),
    json('districts.json'),
    json('subdistricts.json'),
  ]);

  const provinceName = new Map(provinces.map((p) => [String(p.provinceCode), p.provinceNameTh]));
  const districtName = new Map(districts.map((d) => [String(d.districtCode), d.districtNameTh]));

  const rows = subdistricts
    .map((s) => {
      const provinceCode = String(s.provinceCode);
      const districtCode = String(s.districtCode);
      return [
        provinceCode,
        provinceName.get(provinceCode) || '',
        districtCode,
        districtName.get(districtCode) || '',
        String(s.subdistrictCode),
        s.subdistrictNameTh || '',
      ];
    })
    .filter((row) => row[0] && row[2] && row[4] && row[5])
    .sort((a, b) => a[4].localeCompare(b[4]));

  const lines = ['province_code,province_name,district_code,district_name,subdistrict_code,subdistrict_name'];
  for (const row of rows) lines.push(row.map(csvCell).join(','));

  fs.writeFileSync(OUT, `${lines.join('\n')}\n`, 'utf8');

  const districtCount = new Set(rows.map((row) => row[2])).size;
  console.log(`areas.csv: ${rows.length} subdistricts, ${districtCount} districts, ${provinces.length} provinces`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

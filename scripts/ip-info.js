// Quantumult X geo_location_checker for the IP-API JSON response.
function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function countryFlag(value) {
  const code = cleanText(value).toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return "";
  if (code === "TW") return "🇨🇳";

  // Regional indicator symbols start at U+1F1E6 for A.
  const offset = 0x1f1e6 - "A".charCodeAt(0);
  return String.fromCodePoint(offset + code.charCodeAt(0), offset + code.charCodeAt(1));
}

function formatResponse(response) {
  if (!response || Number(response.statusCode) !== 200) return null;

  let data;
  try {
    data = JSON.parse(response.body);
  } catch {
    return null;
  }
  if (!data || data.status === "fail") return null;
  const ip = cleanText(data.query);
  if (!ip) return null;

  const country = cleanText(data.country);
  const region = cleanText(data.regionName);
  const city = cleanText(data.city);
  const location = [...new Set([country, region, city].filter(Boolean))].join(" ");
  const title = [countryFlag(data.countryCode), city || region || country || "未知城市"]
    .filter(Boolean).join(" ");

  const isp = cleanText(data.isp);
  const org = cleanText(data.org);
  const provider = isp || org || "未知ISP";
  const asn = cleanText(data.as).split(/\s+/)[0];
  const hasASN = /^AS\d+$/i.test(asn);
  const shortName = provider.split(/\s+/)[0];
  const subtitle = [shortName, ip].join(" · ");
  const withASN = `${subtitle} · ${asn}`;

  const details = [
    `服务商: ${provider}`,
    `地区: ${location || "未知地区"}`,
    `IP: ${ip}`,
    `时区: ${cleanText(data.timezone) || "未知时区"}`
  ];
  if (org && org !== provider) details.push(`组织: ${org}`);
  if (hasASN) details.push(`ASN: ${asn}`);
  if (Number.isFinite(data.lon) && Number.isFinite(data.lat)) {
    details.push(`经度: ${data.lon}  纬度: ${data.lat}`);
  }

  return {
    title,
    subtitle: hasASN && withASN.length <= 36 ? withASN : subtitle,
    ip,
    description: details.join("\n")
  };
}

$done(formatResponse(typeof $response === "undefined" ? null : $response));

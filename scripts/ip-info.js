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

// Approximate single-line width, counting CJK characters as two columns.
function displayWidth(value) {
  return Array.from(value).reduce((width, ch) => width + (ch.charCodeAt(0) > 127 ? 2 : 1), 0);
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
  const places = [city, region, country].filter(Boolean);
  const place = places.find(name => displayWidth(name) <= 14)
    || cleanText(data.countryCode).slice(0, 2)
    || (places.length ? Array.from(places[0]).slice(0, 6).join("") + "…" : "未知城市");
  const placeTitle = [countryFlag(data.countryCode), place]
    .filter(Boolean).join(" ");

  const isp = cleanText(data.isp);
  const org = cleanText(data.org);
  const provider = isp || org || "未知ISP";
  const asn = cleanText(data.as).split(/\s+/)[0];
  const hasASN = /^AS\d+$/i.test(asn);
  const title = hasASN ? `${placeTitle} · ${asn}` : placeTitle;
  // Keep long IPv6 addresses intact in ip and description.
  const displayIP = ip.length <= 18 ? ip : `${ip.slice(0, 8)}…${ip.slice(-6)}`;
  const shortName = (isp || org).split(/\s+/)[0];
  const subtitle = [shortName, displayIP].filter(Boolean).join(" · ");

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
    subtitle,
    ip,
    description: details.join("\n")
  };
}

$done(formatResponse(typeof $response === "undefined" ? null : $response));

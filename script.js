const form = document.getElementById("route-form");
const originInput = document.getElementById("origin");
const destinationInput = document.getElementById("destination");
const resultSection = document.getElementById("result");
const messageEl = document.getElementById("message");
const distanceEl = document.getElementById("distance");
const mapLink = document.getElementById("map-link");

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function geocode(query) {
  const params = new URLSearchParams({
    format: "json",
    q: query,
    limit: "1",
    addressdetails: "1",
    "accept-language": "ko",
  });
  const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`);
  if (!response.ok) {
    throw new Error("주소 조회 중 오류가 발생했습니다.");
  }
  const results = await response.json();
  return results[0] || null;
}

function getDistanceKm(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return 6371 * c;
}

function formatDistance(distanceKm) {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(2)} km`;
}

function showResult(message, distanceText, linkUrl) {
  messageEl.textContent = message;
  distanceEl.textContent = `총 거리: ${distanceText}`;
  mapLink.href = linkUrl;
  mapLink.classList.remove("hidden");
  resultSection.classList.remove("hidden");
}

function showError(errorText) {
  messageEl.textContent = errorText;
  distanceEl.textContent = "";
  mapLink.href = "#";
  mapLink.classList.add("hidden");
  resultSection.classList.remove("hidden");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  resultSection.classList.add("hidden");
  messageEl.textContent = "조회 중... 잠시만 기다려주세요.";
  distanceEl.textContent = "";
  mapLink.href = "#";
  resultSection.classList.remove("hidden");

  const origin = originInput.value.trim();
  const destination = destinationInput.value.trim();

  if (!origin || !destination) {
    showError("출발지와 도착지를 모두 입력해주세요.");
    return;
  }

  try {
    const [originData, destinationData] = await Promise.all([
      geocode(origin),
      geocode(destination),
    ]);

    if (!originData || !destinationData) {
      showError("출발지 또는 도착지를 찾을 수 없습니다. 정확한 주소나 지명인지 확인해주세요.");
      return;
    }

    const lat1 = parseFloat(originData.lat);
    const lon1 = parseFloat(originData.lon);
    const lat2 = parseFloat(destinationData.lat);
    const lon2 = parseFloat(destinationData.lon);
    const distanceKm = getDistanceKm(lat1, lon1, lat2, lon2);
    const distanceText = formatDistance(distanceKm);

    const message = `출발지: ${originData.display_name}\n도착지: ${destinationData.display_name}`;
    const mapUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${lat1},${lon1};${lat2},${lon2}`;

    showResult(message, distanceText, mapUrl);
  } catch (error) {
    showError(error.message || "거리 계산 중 오류가 발생했습니다.");
  }
});

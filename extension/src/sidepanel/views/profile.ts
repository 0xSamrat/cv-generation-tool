type NavigateFn = (view: "login" | "dashboard" | "history" | "settings" | "applying" | "profile") => void;

export interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  countryCode: string;
  phone: string;
  city: string;
  residenceCountry: string;
  workCountries: string[];
  workAuthorized: string;
  previouslyEmployed: string;
  currentEmployer: string;
  currentJobTitle: string;
}

const COUNTRY_CODES = [
  { code: "+1", label: "US/CA (+1)" },
  { code: "+44", label: "UK (+44)" },
  { code: "+91", label: "India (+91)" },
  { code: "+49", label: "Germany (+49)" },
  { code: "+33", label: "France (+33)" },
  { code: "+61", label: "Australia (+61)" },
  { code: "+81", label: "Japan (+81)" },
  { code: "+86", label: "China (+86)" },
  { code: "+55", label: "Brazil (+55)" },
  { code: "+971", label: "UAE (+971)" },
  { code: "+65", label: "Singapore (+65)" },
  { code: "+31", label: "Netherlands (+31)" },
  { code: "+46", label: "Sweden (+46)" },
  { code: "+41", label: "Switzerland (+41)" },
  { code: "+353", label: "Ireland (+353)" },
  { code: "+972", label: "Israel (+972)" },
  { code: "+82", label: "S. Korea (+82)" },
  { code: "+34", label: "Spain (+34)" },
  { code: "+39", label: "Italy (+39)" },
  { code: "+48", label: "Poland (+48)" },
  { code: "+47", label: "Norway (+47)" },
  { code: "+45", label: "Denmark (+45)" },
  { code: "+358", label: "Finland (+358)" },
  { code: "+64", label: "New Zealand (+64)" },
  { code: "+27", label: "South Africa (+27)" },
  { code: "+52", label: "Mexico (+52)" },
  { code: "+60", label: "Malaysia (+60)" },
  { code: "+63", label: "Philippines (+63)" },
  { code: "+66", label: "Thailand (+66)" },
  { code: "+90", label: "Turkey (+90)" },
  { code: "+7", label: "Russia (+7)" },
  { code: "+380", label: "Ukraine (+380)" },
  { code: "+62", label: "Indonesia (+62)" },
  { code: "+84", label: "Vietnam (+84)" },
  { code: "+92", label: "Pakistan (+92)" },
  { code: "+880", label: "Bangladesh (+880)" },
  { code: "+234", label: "Nigeria (+234)" },
  { code: "+254", label: "Kenya (+254)" },
  { code: "+20", label: "Egypt (+20)" },
];

const COUNTRIES = [
  "United States", "Canada", "United Kingdom", "Germany", "France", "Australia",
  "Japan", "China", "India", "Brazil", "UAE", "Singapore", "Netherlands", "Sweden",
  "Switzerland", "Ireland", "Israel", "South Korea", "Spain", "Italy", "Poland",
  "Norway", "Denmark", "Finland", "New Zealand", "South Africa", "Mexico",
  "Malaysia", "Philippines", "Thailand", "Turkey", "Russia", "Ukraine",
  "Indonesia", "Vietnam", "Pakistan", "Bangladesh", "Nigeria", "Kenya", "Egypt",
  "Argentina", "Chile", "Colombia", "Peru", "Czech Republic", "Austria", "Belgium",
  "Portugal", "Greece", "Romania", "Hungary",
];

export async function renderProfile(app: HTMLElement, navigate: NavigateFn) {
  // Load from API first, fall back to local cache
  let profile: UserProfile = getDefaultProfile();
  try {
    const apiRes = await chrome.runtime.sendMessage({ type: "GET_APPLY_PROFILE" });
    if (apiRes.profile) {
      profile = { ...getDefaultProfile(), ...apiRes.profile };
      // Cache locally
      await chrome.storage.local.set({ userProfile: profile });
    } else {
      // No server profile — use local cache if available
      const storage = await chrome.storage.local.get("userProfile");
      if (storage.userProfile) profile = storage.userProfile;
    }
  } catch {
    const storage = await chrome.storage.local.get("userProfile");
    if (storage.userProfile) profile = storage.userProfile;
  }

  app.innerHTML = `
    <div class="header">
      <h2>My Profile</h2>
      <button class="btn btn-sm btn-secondary" id="back-btn">Back</button>
    </div>

    <p style="font-size:12px;color:#6b7280;margin-bottom:12px">
      Fill this once — auto-fill will use these details for every application.
    </p>

    <div class="profile-form" style="display:flex;flex-direction:column;gap:10px">
      <div class="form-row" style="display:flex;gap:8px">
        <div style="flex:1">
          <label class="form-label">First Name</label>
          <input type="text" id="pf-firstName" value="${esc(profile.firstName)}" class="form-input">
        </div>
        <div style="flex:1">
          <label class="form-label">Last Name</label>
          <input type="text" id="pf-lastName" value="${esc(profile.lastName)}" class="form-input">
        </div>
      </div>

      <div>
        <label class="form-label">Email</label>
        <input type="email" id="pf-email" value="${esc(profile.email)}" class="form-input">
      </div>

      <div>
        <label class="form-label">Phone</label>
        <div style="display:flex;gap:6px">
          <select id="pf-countryCode" class="form-input" style="width:130px">
            ${COUNTRY_CODES.map((c) =>
              `<option value="${c.code}" ${profile.countryCode === c.code ? "selected" : ""}>${c.label}</option>`
            ).join("")}
          </select>
          <input type="tel" id="pf-phone" value="${esc(profile.phone)}" class="form-input" style="flex:1" placeholder="Phone number">
        </div>
      </div>

      <div>
        <label class="form-label">Location (City)</label>
        <input type="text" id="pf-city" value="${esc(profile.city)}" class="form-input" placeholder="e.g. San Francisco">
      </div>

      <div>
        <label class="form-label">Country where you currently reside</label>
        <select id="pf-residenceCountry" class="form-input">
          <option value="">Select country</option>
          ${COUNTRIES.map((c) =>
            `<option value="${c}" ${profile.residenceCountry === c ? "selected" : ""}>${c}</option>`
          ).join("")}
        </select>
      </div>

      <div>
        <label class="form-label">Countries you can work in</label>
        <p style="font-size:11px;color:#9ca3af;margin:0 0 4px">First one is primary. Click to add more.</p>
        <div id="work-countries-list" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px">
        </div>
        <select id="pf-addWorkCountry" class="form-input">
          <option value="">+ Add country</option>
          ${COUNTRIES.map((c) => `<option value="${c}">${c}</option>`).join("")}
        </select>
      </div>

      <div>
        <label class="form-label">Are you authorized to work in the selected location(s)?</label>
        <select id="pf-workAuthorized" class="form-input">
          <option value="Yes" ${profile.workAuthorized === "Yes" ? "selected" : ""}>Yes</option>
          <option value="No" ${profile.workAuthorized === "No" ? "selected" : ""}>No</option>
          <option value="Yes, with sponsorship" ${profile.workAuthorized === "Yes, with sponsorship" ? "selected" : ""}>Yes, with sponsorship</option>
        </select>
      </div>

      <div>
        <label class="form-label">Have you ever been employed by this company or its affiliate?</label>
        <select id="pf-previouslyEmployed" class="form-input">
          <option value="No" ${profile.previouslyEmployed === "No" ? "selected" : ""}>No</option>
          <option value="Yes" ${profile.previouslyEmployed === "Yes" ? "selected" : ""}>Yes</option>
        </select>
        <p style="font-size:11px;color:#9ca3af;margin:2px 0 0">Default: No. Change per application if needed.</p>
      </div>

      <div>
        <label class="form-label">Current / Previous Employer</label>
        <input type="text" id="pf-currentEmployer" value="${esc(profile.currentEmployer)}" class="form-input" placeholder="Company name">
      </div>

      <div>
        <label class="form-label">Current / Previous Job Title</label>
        <input type="text" id="pf-currentJobTitle" value="${esc(profile.currentJobTitle)}" class="form-input" placeholder="e.g. Software Engineer">
      </div>

      <button class="btn btn-primary" id="save-profile-btn" style="width:100%;margin-top:8px;padding:10px">
        Save Profile
      </button>
    </div>

    <style>
      .form-label { display:block; font-size:12px; font-weight:500; color:#374151; margin-bottom:3px; }
      .form-input { width:100%; padding:7px 10px; border:1px solid #d1d5db; border-radius:6px; font-size:13px; box-sizing:border-box; }
      .form-input:focus { outline:none; border-color:#2563eb; box-shadow:0 0 0 2px rgba(37,99,235,0.15); }
      .work-country-tag { display:inline-flex; align-items:center; gap:4px; padding:3px 8px; background:#eff6ff; color:#1d4ed8; border-radius:12px; font-size:12px; }
      .work-country-tag .remove-tag { cursor:pointer; font-weight:bold; color:#93c5fd; }
      .work-country-tag .remove-tag:hover { color:#1d4ed8; }
      .work-country-tag.primary { background:#dbeafe; border:1px solid #93c5fd; }
    </style>
  `;

  // --- Work countries tag management ---
  let workCountries = [...(profile.workCountries || [])];

  function renderWorkCountryTags() {
    const container = document.getElementById("work-countries-list")!;
    container.innerHTML = workCountries.map((c, i) =>
      `<span class="work-country-tag ${i === 0 ? "primary" : ""}">
        ${i === 0 ? "&#9733; " : ""}${esc(c)}
        <span class="remove-tag" data-idx="${i}">&times;</span>
      </span>`
    ).join("");

    container.querySelectorAll(".remove-tag").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const idx = parseInt((e.target as HTMLElement).dataset.idx!, 10);
        workCountries.splice(idx, 1);
        renderWorkCountryTags();
      });
    });
  }

  renderWorkCountryTags();

  document.getElementById("pf-addWorkCountry")!.addEventListener("change", (e) => {
    const sel = e.target as HTMLSelectElement;
    const val = sel.value;
    if (val && !workCountries.includes(val)) {
      workCountries.push(val);
      renderWorkCountryTags();
    }
    sel.value = "";
  });

  // --- Navigation ---
  document.getElementById("back-btn")!.addEventListener("click", () => navigate("dashboard"));

  // --- Save ---
  document.getElementById("save-profile-btn")!.addEventListener("click", async () => {
    const updated: UserProfile = {
      firstName: val("pf-firstName"),
      lastName: val("pf-lastName"),
      email: val("pf-email"),
      countryCode: (document.getElementById("pf-countryCode") as HTMLSelectElement).value,
      phone: val("pf-phone"),
      city: val("pf-city"),
      residenceCountry: (document.getElementById("pf-residenceCountry") as HTMLSelectElement).value,
      workCountries,
      workAuthorized: (document.getElementById("pf-workAuthorized") as HTMLSelectElement).value,
      previouslyEmployed: (document.getElementById("pf-previouslyEmployed") as HTMLSelectElement).value,
      currentEmployer: val("pf-currentEmployer"),
      currentJobTitle: val("pf-currentJobTitle"),
    };

    // Save locally (fast cache)
    await chrome.storage.local.set({ userProfile: updated });

    // Save to server (persistent)
    const btn = document.getElementById("save-profile-btn") as HTMLButtonElement;
    btn.textContent = "Saving...";
    btn.disabled = true;

    try {
      const res = await chrome.runtime.sendMessage({ type: "SAVE_APPLY_PROFILE", profile: updated });
      if (res.error) {
        btn.textContent = "Saved locally (server error)";
        btn.style.background = "#f59e0b";
      } else {
        btn.textContent = "Saved!";
        btn.style.background = "#22c55e";
      }
    } catch {
      btn.textContent = "Saved locally";
      btn.style.background = "#f59e0b";
    }

    btn.disabled = false;
    setTimeout(() => {
      btn.textContent = "Save Profile";
      btn.style.background = "";
    }, 2000);
  });
}

function getDefaultProfile(): UserProfile {
  return {
    firstName: "", lastName: "", email: "",
    countryCode: "+1", phone: "", city: "",
    residenceCountry: "", workCountries: [],
    workAuthorized: "Yes", previouslyEmployed: "No",
    currentEmployer: "", currentJobTitle: "",
  };
}

function val(id: string): string {
  return (document.getElementById(id) as HTMLInputElement)?.value?.trim() || "";
}

function esc(str: string): string {
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}

/**
 * Check if profile exists and has at least name+email filled.
 * Checks local cache first, then syncs from server if needed.
 */
export async function hasProfile(): Promise<boolean> {
  // Check local cache first (fast)
  const storage = await chrome.storage.local.get("userProfile");
  const local = storage.userProfile as UserProfile | undefined;
  if (local && local.firstName && local.email) return true;

  // Try loading from server
  try {
    const apiRes = await chrome.runtime.sendMessage({ type: "GET_APPLY_PROFILE" });
    if (apiRes.profile && apiRes.profile.firstName && apiRes.profile.email) {
      // Cache locally for next time
      await chrome.storage.local.set({ userProfile: apiRes.profile });
      return true;
    }
  } catch {
    // Server unavailable — rely on local
  }

  return false;
}

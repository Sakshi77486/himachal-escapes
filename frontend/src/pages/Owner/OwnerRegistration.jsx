import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./OwnerRegistration.css";

const API_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const REGISTER_ENDPOINT = `${API_URL}/api/owner/register`;

const STEPS = [
  { id: 1, label: "Your account" },
  { id: 2, label: "Property" },
  { id: 3, label: "Location" },
  { id: 4, label: "Facilities & rules" },
  { id: 5, label: "Photos & price" },
];

const PROPERTY_TYPES = [
  { value: "hotel", label: "Hotel", hint: "Rooms with front desk service" },
  { value: "homestay", label: "Homestay", hint: "Rooms in your own home" },
  { value: "guesthouse", label: "Guest house", hint: "Small stay, shared spaces" },
  { value: "cottage", label: "Cottage or villa", hint: "Whole home for one group" },
  { value: "resort", label: "Resort", hint: "Larger property with activities" },
  { value: "camp", label: "Camp or glamping", hint: "Tents, domes, cabins" },
];

const INDIAN_STATES_AND_UTS = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

const AMENITIES = [
  "Free Wi-Fi",
  "Hot water",
  "Parking",
  "Heater",
  "Kitchen access",
  "Restaurant",
  "Mountain view",
  "Balcony",
  "Bonfire area",
  "Power backup",
  "Room service",
  "Laundry",
  "Travel desk",
  "Garden",
  "Attached bathroom",
];

const MAX_PHOTOS = 8;
const MIN_PHOTOS = 3;
const MAX_PHOTO_MB = 5;

const INITIAL_DATA = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  propertyType: "",
  propertyName: "",
  description: "",
  totalRooms: "",
  address: "",
  town: "",
  state: "",
  district: "",
  pincode: "",
  landmark: "",
  amenities: [],
  mealPlan: "none",
  checkIn: "12:00",
  checkOut: "10:00",
  pets: "no",
  cancellation: "free-48h",
  pricePerNight: "",
  agree: false,
};

const CONFETTI = Array.from({ length: 30 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 7) * 0.12,
  duration: 2.8 + (i % 5) * 0.45,
  color: ["#b93a28", "#1f4d3a", "#e6a93b", "#7fb7d1"][i % 4],
  rotate: (i * 53) % 360,
  size: 6 + (i % 3) * 3,
}));

function validate(step, data, photos) {
  const e = {};

  if (step === 1) {
    if (data.fullName.trim().length < 2)
      e.fullName = "Enter your full name.";

    if (!/^\S+@\S+\.\S+$/.test(data.email))
      e.email = "Enter a valid email address.";

    if (!/^[6-9]\d{9}$/.test(data.phone))
      e.phone = "Enter a 10-digit mobile number.";

    if (data.password.length < 12) {
      e.password = "Use at least 12 characters.";
    } else if (
      !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/.test(data.password)
    ) {
      e.password = "Include uppercase, lowercase, number and special character.";
    }

    if (data.confirmPassword !== data.password)
      e.confirmPassword = "Passwords do not match.";
  }

  if (step === 2) {
    if (!data.propertyType)
      e.propertyType = "Choose the type that fits best.";

    if (data.propertyName.trim().length < 3)
      e.propertyName = "Enter your property name.";

    if (data.description.trim().length < 30)
      e.description = "Write at least 30 characters.";

    if (!(Number(data.totalRooms) >= 1))
      e.totalRooms = "Enter the number of rooms.";
  }

  if (step === 3) {
    if (data.address.trim().length < 5)
      e.address = "Enter the street address.";

    if (data.town.trim().length < 2)
      e.town = "Enter the village or town.";

    if (!data.state)
      e.state = "Select a state or union territory.";

    if (data.district.trim().length < 2)
      e.district = "Enter your district.";

    if (!/^\d{6}$/.test(data.pincode))
      e.pincode = "Enter a valid 6-digit PIN code.";
  }

  if (step === 4) {
    if (data.amenities.length === 0)
      e.amenities = "Select at least one facility.";
  }

  if (step === 5) {
    if (!(Number(data.pricePerNight) >= 100))
      e.pricePerNight = "Enter a price of at least ₹100.";

    if (photos.length < MIN_PHOTOS)
      e.photos = `Add at least ${MIN_PHOTOS} photos.`;

    if (!data.agree)
      e.agree = "Please accept the terms.";
  }

  return e;
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className={`or-field ${error ? "has-error" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}

      {hint && !error && (
        <span className="or-hint">{hint}</span>
      )}

      {error && (
        <span className="or-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

function EyeIcon({ off }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {off ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5.5 0 9 6 9 6a15.7 15.7 0 0 1-3.2 3.9" />
          <path d="M6.6 6.7C4.1 8.3 3 12 3 12s3.5 6 9 6c1.6 0 3-.4 4.2-1" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </>
      ) : (
        <>
          <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

function PasswordInput({ id, name, value, onChange, autoComplete }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="or-password">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
      />

      <button
        type="button"
        className="or-eye"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
      >
        <EyeIcon off={visible} />
      </button>
    </div>
  );
}

const ICON_PATHS = {
  hotel: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <path d="M8 7h2M14 7h2M8 11h2M14 11h2M10 21v-4h4v4" />
    </>
  ),

  homestay: (
    <>
      <path d="M3 11l9-7 9 7" />
      <path d="M5 10v10h14V10" />
      <path d="M10 20v-5h4v5" />
    </>
  ),

  guesthouse: (
    <>
      <path d="M3 20h18" />
      <path d="M5 20V9l7-5 7 5v11" />
      <path d="M9 12h2M13 12h2M9 16h2M13 16h2" />
    </>
  ),

  cottage: (
    <>
      <path d="M3 20L12 4l9 16z" />
      <path d="M10 20v-5h4v5" />
    </>
  ),

  resort: (
    <>
      <circle cx="17" cy="7" r="3" />
      <path d="M3 17c2 0 2-1.5 4.5-1.5S10 17 12 17s2-1.5 4.5-1.5S19 17 21 17" />
      <path d="M3 21c2 0 2-1.5 4.5-1.5S10 21 12 21s2-1.5 4.5-1.5S19 21 21 21" />
    </>
  ),

  camp: (
    <>
      <path d="M2 20L12 4l10 16z" />
      <path d="M12 4v16" />
      <path d="M9 20l3-6 3 6" />
    </>
  ),
};

function TypeIcon({ type }) {
  return (
    <svg
      className="or-type-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[type]}
    </svg>
  );
}

function MountainScene({ progress }) {
  const trailRef = useRef(null);
  const [pos, setPos] = useState({ x: 30, y: 288 });

  useEffect(() => {
    const path = trailRef.current;

    if (!path) return;

    const point = path.getPointAtLength(
      path.getTotalLength() * progress
    );

    setPos({ x: point.x, y: point.y });
  }, [progress]);

  const sunY = 235 - progress * 175;

  const trail =
    "M30 288 C 90 272, 40 252, 110 236 S 70 202, 128 182 S 118 122, 150 76";

  return (
    <svg
      className="or-scene"
      viewBox="0 0 300 300"
      role="img"
      aria-label="Mountain trail"
    >
      <defs>
        <linearGradient id="or-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fb7d1" />
          <stop offset="1" stopColor="#dcebe6" />
        </linearGradient>

        <linearGradient id="or-dawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9a58a" />
          <stop offset="1" stopColor="#f8dcb8" />
        </linearGradient>

        <radialGradient id="or-glow">
          <stop offset="0" stopColor="#ffe3a3" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffe3a3" stopOpacity="0" />
        </radialGradient>

        <g id="or-pine">
          <path d="M0 -20 L7 -7 L3.5 -7 L9 2 L5 2 L11 11 L-11 11 L-5 2 L-9 2 L-3.5 -7 L-7 -7 Z" />
        </g>
      </defs>

      <rect width="300" height="300" fill="url(#or-sky)" />

      <rect
        width="300"
        height="300"
        fill="url(#or-dawn)"
        style={{
          opacity: 1 - progress,
          transition: "opacity 1.2s ease",
        }}
      />

      <g
        style={{
          transform: `translate(235px, ${sunY}px)`,
          transition: "transform 1.2s ease",
        }}
      >
        <circle r="38" fill="url(#or-glow)" />
        <circle r="13" fill="#ffd27a" />
      </g>

      <g transform="translate(0 52)" fill="#fff" opacity="0.85">
        <ellipse cx="0" cy="0" rx="22" ry="7" />
        <ellipse cx="-12" cy="-5" rx="12" ry="6" />
        <ellipse cx="10" cy="-6" rx="14" ry="7" />
      </g>

      <g transform="translate(0 100)" fill="#fff" opacity="0.7">
        <ellipse cx="0" cy="0" rx="16" ry="5" />
        <ellipse cx="-8" cy="-4" rx="9" ry="5" />
        <ellipse cx="8" cy="-4" rx="10" ry="5" />
      </g>

      <path
        d="M0 300 L0 170 L50 120 L85 150 L130 85 L150 70 L175 100 L215 130 L250 105 L300 160 L300 300 Z"
        fill="#86aa9d"
      />

      <path
        d="M0 300 L0 215 L45 185 L90 215 L140 175 L195 220 L245 190 L300 225 L300 300 Z"
        fill="#4a8570"
      />

      <path
        d="M0 300 L0 250 Q75 225 150 245 T300 240 L300 300 Z"
        fill="#17402f"
      />

      <g fill="#0e2a1e">
        <use href="#or-pine" x="15" y="244" />
        <use href="#or-pine" x="60" y="236" />
        <use href="#or-pine" x="225" y="251" />
        <use href="#or-pine" x="285" y="242" />
      </g>

      <path
        d={trail}
        fill="none"
        stroke="#fff"
        strokeOpacity="0.4"
        strokeWidth="2"
        strokeDasharray="2 6"
      />

      <path
        ref={trailRef}
        d={trail}
        fill="none"
        stroke="#ffd9a0"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="1"
        style={{
          strokeDashoffset: 1 - progress,
          transition: "stroke-dashoffset 1s ease",
        }}
      />

      <g
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px)`,
          transition: "transform 1s ease",
        }}
      >
        <circle r="7" fill="#fff" />
        <circle r="5.5" fill="#fff" stroke="#b93a28" strokeWidth="2.5" />
      </g>
    </svg>
  );
}

export default function OwnerRegistration() {
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState("forward");

  const [data, setData] = useState(() => ({
    ...INITIAL_DATA,
    email: location.state?.email || "",
  }));

  const [photos, setPhotos] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState(false);

  const headingRef = useRef(null);
  const photosRef = useRef([]);

  photosRef.current = photos;

  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) =>
        URL.revokeObjectURL(p.url)
      );
    };
  }, []);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step, done]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  };

  const setDigits = (name, max) => (e) => {
    const value = e.target.value
      .replace(/\D/g, "")
      .slice(0, max);

    setData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  };

  const handleStateChange = (e) => {
    const selectedState = e.target.value;

    setData((prev) => ({
      ...prev,
      state: selectedState,
      district: "",
      pincode: "",
    }));

    setErrors((prev) => ({
      ...prev,
      state: undefined,
      district: undefined,
      pincode: undefined,
    }));
  };

  const toggleAmenity = (item) => {
    setData((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(item)
        ? prev.amenities.filter((a) => a !== item)
        : [...prev.amenities, item],
    }));

    if (errors.amenities) {
      setErrors((prev) => ({
        ...prev,
        amenities: undefined,
      }));
    }
  };

  const handlePhotos = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";

    let message = "";
    const accepted = [];

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        message = "Only image files are allowed.";
        continue;
      }

      if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
        message = `Each photo must be under ${MAX_PHOTO_MB} MB.`;
        continue;
      }

      accepted.push({
        file,
        url: URL.createObjectURL(file),
      });
    }

    const room = MAX_PHOTOS - photos.length;

    if (accepted.length > room) {
      accepted
        .slice(room)
        .forEach((p) => URL.revokeObjectURL(p.url));

      message = `You can add up to ${MAX_PHOTOS} photos.`;
    }

    setPhotos((prev) => [
      ...prev,
      ...accepted.slice(0, room),
    ]);

    setErrors((prev) => ({
      ...prev,
      photos: message || undefined,
    }));
  };

  const removePhoto = (index) => {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[index].url);

      return prev.filter((_, i) => i !== index);
    });
  };

  const goBack = () => {
    setServerError("");
    setDirection("back");
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const found = validate(step, data, photos);

    setErrors(found);

    if (Object.keys(found).length > 0) return;

    if (step < STEPS.length) {
      setDirection("forward");
      setStep((s) => s + 1);
      return;
    }

    setLoading(true);

    try {
      const body = new FormData();

      const {
        confirmPassword,
        amenities,
        agree,
        ...fields
      } = data;

      Object.entries(fields).forEach(([key, value]) => {
        body.append(
          key,
          key === "pets" ? String(value === "yes") : value
        );
      });

      body.append("amenities", JSON.stringify(amenities));
      body.append("agree", String(agree));
      photos.forEach((p) => {
        body.append("photos", p.file);
      });

      const res = await fetch(REGISTER_ENDPOINT, {
        method: "POST",
        body,
      });

      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        const detail = Array.isArray(result.detail)
          ? result.detail.map((item) => item.msg).join(", ")
          : result.detail;

        throw new Error(
          result.message || detail || "Registration failed."
        );
      }

      setDone(true);
    } catch (err) {
      setServerError(
        err.message === "Failed to fetch"
          ? "Cannot reach the server. Check that the backend is running."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="or-page">
        <div className="or-confetti-wrap" aria-hidden="true">
          {CONFETTI.map((c, i) => (
            <span
              key={i}
              className="or-confetti"
              style={{
                left: `${c.left}%`,
                width: c.size,
                height: c.size * 1.6,
                background: c.color,
                animationDelay: `${c.delay}s`,
                animationDuration: `${c.duration}s`,
                "--rot": `${c.rotate}deg`,
              }}
            />
          ))}
        </div>

        <div className="or-card or-success">
          <h1 ref={headingRef} tabIndex={-1}>
            Registration received
          </h1>

          <p>
            Thanks, {data.fullName.split(" ")[0]}.
            We will review <strong>{data.propertyName}</strong> and
            email you at {data.email} once it is approved.
          </p>

          <button
            type="button"
            className="or-btn or-btn-primary"
            onClick={() => navigate("/")}
          >
            Back to home
          </button>
        </div>
      </div>
    );
  }

  const progress = (step - 1) / (STEPS.length - 1);

  return (
    <div className="or-page">
      <div className="or-shell">

        <aside className="or-aside">
          <h2>List your property in Himachal</h2>

          <div className="or-scene-wrap">
            <MountainScene progress={progress} />
          </div>

          <ol className="or-steps">
            {STEPS.map((s) => (
              <li
                key={s.id}
                className={
                  step === s.id
                    ? "is-current"
                    : step > s.id
                    ? "is-done"
                    : ""
                }
                aria-current={step === s.id ? "step" : undefined}
              >
                <span className="or-step-dot">
                  {step > s.id ? "✓" : s.id}
                </span>

                <span>{s.label}</span>
              </li>
            ))}
          </ol>
        </aside>

        <div className="or-card">
          <div className="or-bar" aria-hidden="true">
            <span
              style={{
                width: `${(step / STEPS.length) * 100}%`,
              }}
            />
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <p className="or-step-count">
              Step {step} of {STEPS.length}
            </p>

            <h1 ref={headingRef} tabIndex={-1}>
              {STEPS[step - 1].label}
            </h1>

            <div
              key={step}
              className={`or-step-body ${direction}`}
            >

              {step === 1 && (
                <>
                  <Field id="fullName" label="Full name" error={errors.fullName}>
                    <input
                      id="fullName"
                      name="fullName"
                      value={data.fullName}
                      onChange={handleChange}
                      autoComplete="name"
                    />
                  </Field>

                  <Field
                    id="email"
                    label="Email address"
                    error={errors.email}
                  >
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={data.email}
                      onChange={handleChange}
                      autoComplete="email"
                    />
                  </Field>

                  <Field id="phone" label="Mobile number" error={errors.phone}>
                    <div className="or-phone">
                      <span>+91</span>
                      <input
                        id="phone"
                        name="phone"
                        inputMode="numeric"
                        value={data.phone}
                        onChange={setDigits("phone", 10)}
                      />
                    </div>
                  </Field>

                  <Field id="password" label="Password" error={errors.password}>
                    <PasswordInput
                      id="password"
                      name="password"
                      value={data.password}
                      onChange={handleChange}
                      autoComplete="new-password"
                    />
                  </Field>

                  <Field
                    id="confirmPassword"
                    label="Confirm password"
                    error={errors.confirmPassword}
                  >
                    <PasswordInput
                      id="confirmPassword"
                      name="confirmPassword"
                      value={data.confirmPassword}
                      onChange={handleChange}
                      autoComplete="new-password"
                    />
                  </Field>
                </>
              )}

              {step === 2 && (
                <>
                  <fieldset className="or-field">
                    <legend>What kind of property is it?</legend>

                    <div className="or-types">
                      {PROPERTY_TYPES.map((t) => (
                        <label
                          key={t.value}
                          className={`or-type ${
                            data.propertyType === t.value
                              ? "is-selected"
                              : ""
                          }`}
                        >
                          <input
                            type="radio"
                            name="propertyType"
                            value={t.value}
                            checked={data.propertyType === t.value}
                            onChange={handleChange}
                          />

                          <TypeIcon type={t.value} />

                          <strong>{t.label}</strong>
                          <small>{t.hint}</small>
                        </label>
                      ))}
                    </div>

                    {errors.propertyType && (
                      <span className="or-error">
                        {errors.propertyType}
                      </span>
                    )}
                  </fieldset>

                  <Field
                    id="propertyName"
                    label="Property name"
                    error={errors.propertyName}
                  >
                    <input
                      id="propertyName"
                      name="propertyName"
                      value={data.propertyName}
                      onChange={handleChange}
                    />
                  </Field>

                  <Field
                    id="description"
                    label="Describe your property"
                    error={errors.description}
                    hint={`${data.description.length}/500 characters`}
                  >
                    <textarea
                      id="description"
                      name="description"
                      rows={4}
                      maxLength={500}
                      value={data.description}
                      onChange={handleChange}
                    />
                  </Field>

                  <Field
                    id="totalRooms"
                    label="Number of rooms guests can book"
                    error={errors.totalRooms}
                  >
                    <input
                      id="totalRooms"
                      name="totalRooms"
                      inputMode="numeric"
                      value={data.totalRooms}
                      onChange={setDigits("totalRooms", 3)}
                    />
                  </Field>
                </>
              )}

              {step === 3 && (
                <>
                  <Field
                    id="address"
                    label="Street address"
                    error={errors.address}
                  >
                    <input
                      id="address"
                      name="address"
                      value={data.address}
                      onChange={handleChange}
                    />
                  </Field>

                  <div className="or-row">
                    <Field
                      id="town"
                      label="Village or town"
                      error={errors.town}
                    >
                      <input
                        id="town"
                        name="town"
                        value={data.town}
                        onChange={handleChange}
                      />
                    </Field>

                    <Field
                      id="state"
                      label="State / Union Territory"
                      error={errors.state}
                    >
                      <select
                        id="state"
                        name="state"
                        value={data.state}
                        onChange={handleStateChange}
                      >
                        <option value="">
                          Select state / UT
                        </option>

                        {INDIAN_STATES_AND_UTS.map((state) => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  <div className="or-row">
                    <Field
                      id="district"
                      label="District"
                      error={errors.district}
                    >
                      <input
                        id="district"
                        name="district"
                        value={data.district}
                        onChange={handleChange}
                        placeholder="Enter district"
                      />
                    </Field>

                    <Field
                      id="pincode"
                      label="PIN Code"
                      error={errors.pincode}
                    >
                      <input
                        id="pincode"
                        name="pincode"
                        type="text"
                        inputMode="numeric"
                        value={data.pincode}
                        onChange={setDigits("pincode", 6)}
                        placeholder="Enter 6-digit PIN code"
                        maxLength={6}
                      />
                    </Field>
                  </div>

                  <Field
                    id="landmark"
                    label="Nearby landmark (optional)"
                  >
                    <input
                      id="landmark"
                      name="landmark"
                      value={data.landmark}
                      onChange={handleChange}
                    />
                  </Field>
                </>
              )}

              {step === 4 && (
                <>
                  <fieldset className="or-field">
                    <legend>What can guests use?</legend>

                    <div className="or-checks">
                      {AMENITIES.map((a) => (
                        <label
                          key={a}
                          className={`or-check ${
                            data.amenities.includes(a)
                              ? "is-selected"
                              : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={data.amenities.includes(a)}
                            onChange={() => toggleAmenity(a)}
                          />
                          {a}
                        </label>
                      ))}
                    </div>

                    {errors.amenities && (
                      <span className="or-error">
                        {errors.amenities}
                      </span>
                    )}
                  </fieldset>

                  <div className="or-row">
                    <Field id="mealPlan" label="Meals">
                      <select
                        id="mealPlan"
                        name="mealPlan"
                        value={data.mealPlan}
                        onChange={handleChange}
                      >
                        <option value="none">No meals</option>
                        <option value="breakfast">Breakfast included</option>
                        <option value="half-board">Breakfast and dinner</option>
                        <option value="full-board">All meals included</option>
                      </select>
                    </Field>

                    <Field id="pets" label="Pets">
                      <select
                        id="pets"
                        name="pets"
                        value={data.pets}
                        onChange={handleChange}
                      >
                        <option value="no">Not allowed</option>
                        <option value="yes">Allowed</option>
                      </select>
                    </Field>
                  </div>

                  <div className="or-row">
                    <Field id="checkIn" label="Check-in from">
                      <input
                        id="checkIn"
                        name="checkIn"
                        type="time"
                        value={data.checkIn}
                        onChange={handleChange}
                      />
                    </Field>

                    <Field id="checkOut" label="Check-out by">
                      <input
                        id="checkOut"
                        name="checkOut"
                        type="time"
                        value={data.checkOut}
                        onChange={handleChange}
                      />
                    </Field>
                  </div>

                  <Field id="cancellation" label="Cancellation policy">
                    <select
                      id="cancellation"
                      name="cancellation"
                      value={data.cancellation}
                      onChange={handleChange}
                    >
                      <option value="free-48h">
                        Free cancellation up to 48 hours before
                      </option>
                      <option value="free-7d">
                        Free cancellation up to 7 days before
                      </option>
                      <option value="non-refundable">
                        Non-refundable
                      </option>
                    </select>
                  </Field>
                </>
              )}

              {step === 5 && (
                <>
                  <Field
                    id="pricePerNight"
                    label="Price per night (₹)"
                    error={errors.pricePerNight}
                  >
                    <input
                      id="pricePerNight"
                      name="pricePerNight"
                      inputMode="numeric"
                      value={data.pricePerNight}
                      onChange={setDigits("pricePerNight", 6)}
                    />
                  </Field>

                  <div className="or-field">
                    <label htmlFor="photos">
                      Photos ({photos.length}/{MAX_PHOTOS})
                    </label>

                    <input
                      id="photos"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotos}
                      disabled={photos.length >= MAX_PHOTOS}
                    />

                    <span className="or-hint">
                      Add {MIN_PHOTOS}–{MAX_PHOTOS} photos.
                      Maximum {MAX_PHOTO_MB} MB each.
                    </span>

                    {errors.photos && (
                      <span className="or-error">
                        {errors.photos}
                      </span>
                    )}

                    {photos.length > 0 && (
                      <ul className="or-photos">
                        {photos.map((p, i) => (
                          <li key={p.url}>
                            <img
                              src={p.url}
                              alt={`Property photo ${i + 1}`}
                            />

                            {i === 0 && (
                              <span className="or-cover">Cover</span>
                            )}

                            <button
                              type="button"
                              onClick={() => removePhoto(i)}
                              aria-label={`Remove photo ${i + 1}`}
                            >
                              ×
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="or-field">
                    <label className="or-agree">
                      <input
                        type="checkbox"
                        name="agree"
                        checked={data.agree}
                        onChange={handleChange}
                      />

                      <span>
                        I confirm the details are correct and I am
                        allowed to list this property.
                      </span>
                    </label>

                    {errors.agree && (
                      <span className="or-error">
                        {errors.agree}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>

            {serverError && (
              <div className="or-server-error" role="alert">
                {serverError}
              </div>
            )}

            <div className="or-actions">
              {step > 1 && (
                <button
                  type="button"
                  className="or-btn or-btn-ghost"
                  onClick={goBack}
                  disabled={loading}
                >
                  Back
                </button>
              )}

              <button
                type="submit"
                className="or-btn or-btn-primary"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : step < STEPS.length
                  ? "Continue to Next Step →"
                  : "Submit registration"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
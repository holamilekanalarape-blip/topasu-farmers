"use client";

import { useActionState, useState, type ChangeEvent } from "react";
import {
  applyLoanAction,
  loginAction,
  placeMarketOrderAction,
  placeSeedOrderAction,
  reviewLoanAction,
  saveContactProfileAction,
  saveListingAction,
  savePlatformFeeAction,
  saveSellerProfileAction,
  signupAction,
  type ActionState,
} from "@/app/actions";
import { LIMITS } from "@/lib/contacts";
import { CROPS, LOAN_PURPOSES, MARKET_CATEGORIES, US_STATES } from "@/lib/constants";

const initial: ActionState = {};

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p className="error-text" id={id}>{message}</p>;
}

function useFields(initialFields: Record<string, string>) {
  const [fields, setFields] = useState(initialFields);
  function set(name: string, value: string) {
    setFields((current) => ({ ...current, [name]: value }));
  }
  function bind(name: string) {
    return {
      name,
      value: fields[name] ?? "",
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
        set(name, event.target.value),
    };
  }
  return { fields, set, bind };
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, initial);
  const { bind } = useFields({ email: "", password: "" });
  return (
    <form action={action} noValidate>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" maxLength={LIMITS.email} required aria-invalid={Boolean(state.fieldErrors?.email)} aria-describedby={state.fieldErrors?.email ? "email-error" : undefined} {...bind("email")} />
        <FieldError id="email-error" message={state.fieldErrors?.email} />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" maxLength={LIMITS.password} required aria-invalid={Boolean(state.fieldErrors?.password)} aria-describedby={state.fieldErrors?.password ? "password-error" : undefined} {...bind("password")} />
        <FieldError id="password-error" message={state.fieldErrors?.password} />
      </div>
      <button className="btn btn-forest btn-block" type="submit" disabled={pending}>{pending ? "Logging in…" : "Log in"}</button>
    </form>
  );
}

export function SignupForm() {
  const [state, action, pending] = useActionState(signupAction, initial);
  const [role, setRole] = useState("farmer");
  const { bind } = useFields({ name: "", email: "", phone: "", password: "", whatsapp: "", facebook: "", instagram: "", x: "", tiktok: "" });
  return (
    <form action={action} noValidate>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <fieldset className="field" style={{ border: 0, padding: 0, margin: "0 0 14px" }}>
        <legend style={{ fontWeight: 700, marginBottom: 8 }}>I am joining as</legend>
        <label className="card choice">
          <input type="radio" name="role" value="farmer" checked={role === "farmer"} onChange={() => setRole("farmer")} />
          <span><strong>Farmer or buyer</strong><span className="muted small">Apply for loans, buy seeds, and order US produce.</span></span>
        </label>
        <label className="card choice">
          <input type="radio" name="role" value="seller" checked={role === "seller"} onChange={() => setRole("seller")} />
          <span><strong>Farmer in the USA</strong><span className="muted small">Create a seller profile and list produce.</span></span>
        </label>
        <FieldError id="role-error" message={state.fieldErrors?.role} />
      </fieldset>
      <div className="field">
        <label htmlFor="name">Full name</label>
        <input id="name" autoComplete="name" maxLength={LIMITS.name} required aria-invalid={Boolean(state.fieldErrors?.name)} {...bind("name")} />
        <FieldError id="name-error" message={state.fieldErrors?.name} />
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" maxLength={LIMITS.email} required aria-invalid={Boolean(state.fieldErrors?.email)} {...bind("email")} />
        <FieldError id="email-error" message={state.fieldErrors?.email} />
      </div>
      <ContactFields state={state} bind={bind} phoneRequired />
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="new-password" maxLength={LIMITS.password} required aria-invalid={Boolean(state.fieldErrors?.password)} {...bind("password")} />
        <p className="hint">At least 8 characters, with a letter and a number.</p>
        <FieldError id="password-error" message={state.fieldErrors?.password} />
      </div>
      <button className="btn btn-forest btn-block" type="submit" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
    </form>
  );
}

export function LoanForm() {
  const [state, action, pending] = useActionState(applyLoanAction, initial);
  const { bind } = useFields({
    amount: "", purpose: "", farmName: "", farmLocation: "", farmSize: "", crop: "", years: "", notes: "",
  });
  return (
    <form action={action} noValidate>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <div className="field">
        <label htmlFor="amount">Loan amount ($)</label>
        <input id="amount" inputMode="numeric" maxLength={5} required aria-invalid={Boolean(state.fieldErrors?.amount)} {...bind("amount")} />
        <p className="hint">Between $100 and $50,000.</p>
        <FieldError id="amount-error" message={state.fieldErrors?.amount} />
      </div>
      <div className="field">
        <label htmlFor="purpose">Purpose</label>
        <select id="purpose" required aria-invalid={Boolean(state.fieldErrors?.purpose)} {...bind("purpose")}>
          <option value="" disabled>Choose a purpose</option>
          {LOAN_PURPOSES.map((purpose) => <option key={purpose}>{purpose}</option>)}
        </select>
        <FieldError id="purpose-error" message={state.fieldErrors?.purpose} />
      </div>
      <div className="field">
        <label htmlFor="farmName">Farm name</label>
        <input id="farmName" maxLength={LIMITS.farmName} required aria-invalid={Boolean(state.fieldErrors?.farmName)} {...bind("farmName")} />
        <FieldError id="farmName-error" message={state.fieldErrors?.farmName} />
      </div>
      <div className="field">
        <label htmlFor="farmLocation">Farm location</label>
        <input id="farmLocation" placeholder="Town and state" maxLength={LIMITS.farmLocation} required aria-invalid={Boolean(state.fieldErrors?.farmLocation)} {...bind("farmLocation")} />
        <FieldError id="farmLocation-error" message={state.fieldErrors?.farmLocation} />
      </div>
      <div className="field">
        <label htmlFor="farmSize">Farm size (acres)</label>
        <input id="farmSize" inputMode="decimal" maxLength={6} required aria-invalid={Boolean(state.fieldErrors?.farmSize)} {...bind("farmSize")} />
        <FieldError id="farmSize-error" message={state.fieldErrors?.farmSize} />
      </div>
      <div className="field">
        <label htmlFor="crop">Primary crop</label>
        <select id="crop" required aria-invalid={Boolean(state.fieldErrors?.crop)} {...bind("crop")}>
          <option value="" disabled>Choose a crop</option>
          {CROPS.map((crop) => <option key={crop}>{crop}</option>)}
        </select>
        <FieldError id="crop-error" message={state.fieldErrors?.crop} />
      </div>
      <div className="field">
        <label htmlFor="years">Years farming</label>
        <input id="years" inputMode="numeric" maxLength={2} required aria-invalid={Boolean(state.fieldErrors?.years)} {...bind("years")} />
        <FieldError id="years-error" message={state.fieldErrors?.years} />
      </div>
      <div className="field">
        <label htmlFor="notes">Notes for Topasu staff (optional)</label>
        <textarea id="notes" maxLength={500} {...bind("notes")} />
        <FieldError id="notes-error" message={state.fieldErrors?.notes} />
      </div>
      <button className="btn btn-forest btn-block" type="submit" disabled={pending}>{pending ? "Submitting…" : "Submit application"}</button>
    </form>
  );
}

export function ReviewForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(reviewLoanAction, initial);
  const { bind } = useFields({ note: "" });
  return (
    <form action={action}>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <input type="hidden" name="id" value={id} />
      <div className="field">
        <label htmlFor="note">Note to the farmer</label>
        <textarea id="note" maxLength={LIMITS.reviewNote} placeholder="Optional for approval. Required if you reject." aria-invalid={Boolean(state.fieldErrors?.note)} {...bind("note")} />
        <FieldError id="note-error" message={state.fieldErrors?.note} />
      </div>
      <div className="stack-actions">
        <button className="btn btn-forest" type="submit" name="decision" value="approved" disabled={pending}>Approve</button>
        <button className="btn btn-danger" type="submit" name="decision" value="rejected" disabled={pending}>Reject</button>
      </div>
    </form>
  );
}

function DeliveryFields({
  state,
  bind,
}: {
  state: ActionState;
  bind: (name: string) => {
    name: string;
    value: string;
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  };
}) {
  return (
    <>
      <div className="field">
        <label htmlFor="name">Full name</label>
        <input id="name" maxLength={LIMITS.name} required aria-invalid={Boolean(state.fieldErrors?.name)} {...bind("name")} />
        <FieldError id="name-error" message={state.fieldErrors?.name} />
      </div>
      <div className="field">
        <label htmlFor="phone">Phone</label>
        <input id="phone" type="tel" maxLength={20} required aria-invalid={Boolean(state.fieldErrors?.phone)} {...bind("phone")} />
        <p className="hint">Use a US number, like +12025550101.</p>
        <FieldError id="phone-error" message={state.fieldErrors?.phone} />
      </div>
      <div className="field">
        <label htmlFor="address">Street address</label>
        <input id="address" maxLength={LIMITS.address} required aria-invalid={Boolean(state.fieldErrors?.address)} {...bind("address")} />
        <FieldError id="address-error" message={state.fieldErrors?.address} />
      </div>
      <div className="field">
        <label htmlFor="city">City</label>
        <input id="city" maxLength={LIMITS.city} required aria-invalid={Boolean(state.fieldErrors?.city)} {...bind("city")} />
        <FieldError id="city-error" message={state.fieldErrors?.city} />
      </div>
      <div className="field">
        <label htmlFor="region">State</label>
        <select id="region" required aria-invalid={Boolean(state.fieldErrors?.region)} {...bind("region")}>
          <option value="" disabled>Choose a state</option>
          {US_STATES.map((region) => <option key={region}>{region}</option>)}
        </select>
        <FieldError id="region-error" message={state.fieldErrors?.region} />
      </div>
      <div className="field">
        <label htmlFor="zip">ZIP code</label>
        <input id="zip" inputMode="numeric" autoComplete="postal-code" maxLength={LIMITS.zip} required aria-invalid={Boolean(state.fieldErrors?.zip)} {...bind("zip")} />
        <FieldError id="zip-error" message={state.fieldErrors?.zip} />
      </div>
    </>
  );
}

export function SeedCheckoutForm({ name, phone, paymentsReady }: { name: string; phone: string; paymentsReady: boolean }) {
  const [state, action, pending] = useActionState(placeSeedOrderAction, initial);
  const { bind } = useFields({ name, phone, address: "", city: "", region: "", zip: "" });
  return (
    <form action={action} noValidate>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <DeliveryFields state={state} bind={bind} />
      <div className="notice" role="note">
        <p style={{ margin: 0 }}>
          {paymentsReady
            ? "You will pay on Stripe Checkout. The order is marked paid only after Stripe confirms the payment."
            : "Payments coming soon. Stripe test keys are not configured, so checkout cannot charge a card yet."}
        </p>
      </div>
      <button className="btn btn-forest btn-block" type="submit" disabled={pending || !paymentsReady}>
        {pending ? "Starting checkout…" : paymentsReady ? "Pay with Stripe" : "Payments coming soon"}
      </button>
    </form>
  );
}

export function MarketCheckoutForm({
  name,
  phone,
  sellerId,
  paymentsReady,
}: {
  name: string;
  phone: string;
  sellerId: string;
  paymentsReady: boolean;
}) {
  const [state, action, pending] = useActionState(placeMarketOrderAction, initial);
  const { bind } = useFields({ name, phone, address: "", city: "", region: "", zip: "" });
  return (
    <form action={action} noValidate>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <input type="hidden" name="sellerId" value={sellerId} />
      <DeliveryFields state={state} bind={bind} />
      <div className="notice" role="note">
        <p style={{ margin: 0 }}>
          {paymentsReady
            ? "You will pay this farm on Stripe Checkout. Topasu keeps the platform fee, and the rest goes to the seller."
            : "Payments coming soon. Stripe test keys are not configured, so checkout cannot charge a card yet."}
        </p>
      </div>
      <button className="btn btn-forest btn-block" type="submit" disabled={pending || !paymentsReady}>
        {pending ? "Starting checkout…" : paymentsReady ? "Pay with Stripe" : "Payments coming soon"}
      </button>
    </form>
  );
}

export function PlatformFeeForm({ feePercent }: { feePercent: number }) {
  const [state, action, pending] = useActionState(savePlatformFeeAction, initial);
  const { bind } = useFields({ feePercent: String(feePercent) });
  return (
    <form action={action} noValidate>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.success ? <p className="form-success" role="status">{state.success}</p> : null}
      <div className="field">
        <label htmlFor="feePercent">Platform fee (%)</label>
        <input id="feePercent" inputMode="numeric" maxLength={2} required aria-invalid={Boolean(state.fieldErrors?.feePercent)} {...bind("feePercent")} />
        <p className="hint">Whole number from 0 to 30. New marketplace orders use this rate.</p>
        <FieldError id="fee-error" message={state.fieldErrors?.feePercent} />
      </div>
      <button className="btn btn-forest" type="submit" disabled={pending}>{pending ? "Saving…" : "Save fee"}</button>
    </form>
  );
}

function ContactFields({
  state,
  bind,
  phoneRequired = true,
}: {
  state: ActionState;
  bind: (name: string) => {
    name: string;
    value: string;
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  };
  phoneRequired?: boolean;
}) {
  return (
    <>
      <div className="field">
        <label htmlFor="phone">Cell phone</label>
        <input id="phone" type="tel" autoComplete="tel" maxLength={20} required={phoneRequired} aria-invalid={Boolean(state.fieldErrors?.phone)} {...bind("phone")} />
        <p className="hint">Use a US number, like +12025550101.</p>
        <FieldError id="phone-error" message={state.fieldErrors?.phone} />
      </div>
      <div className="field">
        <label htmlFor="whatsapp">WhatsApp (optional)</label>
        <input id="whatsapp" maxLength={LIMITS.social} placeholder="+12025550101 or https://wa.me/12025550101" aria-invalid={Boolean(state.fieldErrors?.whatsapp)} {...bind("whatsapp")} />
        <FieldError id="whatsapp-error" message={state.fieldErrors?.whatsapp} />
      </div>
      <div className="field">
        <label htmlFor="facebook">Facebook (optional)</label>
        <input id="facebook" maxLength={LIMITS.social} placeholder="handle or https://facebook.com/..." aria-invalid={Boolean(state.fieldErrors?.facebook)} {...bind("facebook")} />
        <FieldError id="facebook-error" message={state.fieldErrors?.facebook} />
      </div>
      <div className="field">
        <label htmlFor="instagram">Instagram (optional)</label>
        <input id="instagram" maxLength={LIMITS.social} placeholder="handle or https://instagram.com/..." aria-invalid={Boolean(state.fieldErrors?.instagram)} {...bind("instagram")} />
        <FieldError id="instagram-error" message={state.fieldErrors?.instagram} />
      </div>
      <div className="field">
        <label htmlFor="x">X (optional)</label>
        <input id="x" maxLength={LIMITS.social} placeholder="handle or https://x.com/..." aria-invalid={Boolean(state.fieldErrors?.x)} {...bind("x")} />
        <FieldError id="x-error" message={state.fieldErrors?.x} />
      </div>
      <div className="field">
        <label htmlFor="tiktok">TikTok (optional)</label>
        <input id="tiktok" maxLength={LIMITS.social} placeholder="handle or https://tiktok.com/@..." aria-invalid={Boolean(state.fieldErrors?.tiktok)} {...bind("tiktok")} />
        <FieldError id="tiktok-error" message={state.fieldErrors?.tiktok} />
      </div>
    </>
  );
}

export function ContactProfileForm({
  name,
  phone,
  whatsapp,
  facebook,
  instagram,
  x,
  tiktok,
}: {
  name: string;
  phone: string;
  whatsapp: string;
  facebook: string;
  instagram: string;
  x: string;
  tiktok: string;
}) {
  const [state, action, pending] = useActionState(saveContactProfileAction, initial);
  const { bind } = useFields({ name, phone, whatsapp, facebook, instagram, x, tiktok });
  return (
    <form action={action} noValidate>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {state.success ? <p className="form-success" role="status">{state.success}</p> : null}
      <div className="field">
        <label htmlFor="name">Full name</label>
        <input id="name" autoComplete="name" maxLength={LIMITS.name} required aria-invalid={Boolean(state.fieldErrors?.name)} {...bind("name")} />
        <FieldError id="name-error" message={state.fieldErrors?.name} />
      </div>
      <ContactFields state={state} bind={bind} />
      <button className="btn btn-forest btn-block" type="submit" disabled={pending}>{pending ? "Saving…" : "Save contact details"}</button>
    </form>
  );
}

export function SellerProfileForm({
  farmName = "",
  city = "",
  stateName = "",
  bio = "",
  name = "",
  phone = "",
  whatsapp = "",
  facebook = "",
  instagram = "",
  x = "",
  tiktok = "",
}: {
  farmName?: string;
  city?: string;
  stateName?: string;
  bio?: string;
  name?: string;
  phone?: string;
  whatsapp?: string;
  facebook?: string;
  instagram?: string;
  x?: string;
  tiktok?: string;
}) {
  const [state, action, pending] = useActionState(saveSellerProfileAction, initial);
  const { bind } = useFields({ farmName, city, state: stateName, bio, name, phone, whatsapp, facebook, instagram, x, tiktok });
  return (
    <form action={action} noValidate>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      <div className="field">
        <label htmlFor="farmName">Farm name</label>
        <input id="farmName" maxLength={LIMITS.farmName} required aria-invalid={Boolean(state.fieldErrors?.farmName)} {...bind("farmName")} />
        <FieldError id="farmName-error" message={state.fieldErrors?.farmName} />
      </div>
      <div className="field">
        <label htmlFor="city">City</label>
        <input id="city" maxLength={LIMITS.city} required aria-invalid={Boolean(state.fieldErrors?.city)} {...bind("city")} />
        <FieldError id="city-error" message={state.fieldErrors?.city} />
      </div>
      <div className="field">
        <label htmlFor="state">State</label>
        <select id="state" required aria-invalid={Boolean(state.fieldErrors?.state)} {...bind("state")}>
          <option value="" disabled>Choose a state</option>
          {US_STATES.map((stateOption) => <option key={stateOption}>{stateOption}</option>)}
        </select>
        <FieldError id="state-error" message={state.fieldErrors?.state} />
      </div>
      <div className="field">
        <label htmlFor="bio">Farm story</label>
        <textarea id="bio" maxLength={LIMITS.bio} {...bind("bio")} />
        <FieldError id="bio-error" message={state.fieldErrors?.bio} />
      </div>
      <div className="field">
        <label htmlFor="name">Contact name</label>
        <input id="name" maxLength={LIMITS.name} required aria-invalid={Boolean(state.fieldErrors?.name)} {...bind("name")} />
        <FieldError id="name-error" message={state.fieldErrors?.name} />
      </div>
      <ContactFields state={state} bind={bind} />
      <button className="btn btn-forest btn-block" type="submit" disabled={pending}>{pending ? "Saving…" : "Save profile"}</button>
    </form>
  );
}

export function ListingForm({
  listing,
}: {
  listing?: {
    id: string;
    name: string;
    category: string;
    description: string;
    price: string;
    unit: string;
    stock: number;
    active: boolean;
  };
}) {
  const [state, action, pending] = useActionState(saveListingAction, initial);
  const { bind } = useFields({
    name: listing?.name ?? "",
    category: listing?.category ?? "",
    description: listing?.description ?? "",
    price: listing?.price ?? "",
    unit: listing?.unit ?? "",
    stock: listing ? String(listing.stock) : "",
    active: listing?.active === false ? "no" : "yes",
  });
  return (
    <form action={action} noValidate>
      {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
      {listing ? <input type="hidden" name="id" value={listing.id} /> : null}
      <div className="field">
        <label htmlFor="name">Product name</label>
        <input id="name" maxLength={LIMITS.listingName} required aria-invalid={Boolean(state.fieldErrors?.name)} {...bind("name")} />
        <FieldError id="name-error" message={state.fieldErrors?.name} />
      </div>
      <div className="field">
        <label htmlFor="category">Category</label>
        <select id="category" required aria-invalid={Boolean(state.fieldErrors?.category)} {...bind("category")}>
          <option value="" disabled>Choose a category</option>
          {MARKET_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
        </select>
        <FieldError id="category-error" message={state.fieldErrors?.category} />
      </div>
      <div className="field">
        <label htmlFor="description">Description</label>
        <textarea id="description" maxLength={LIMITS.description} required aria-invalid={Boolean(state.fieldErrors?.description)} {...bind("description")} />
        <FieldError id="description-error" message={state.fieldErrors?.description} />
      </div>
      <div className="field">
        <label htmlFor="price">Price (USD)</label>
        <input id="price" inputMode="decimal" maxLength={12} required aria-invalid={Boolean(state.fieldErrors?.price)} {...bind("price")} />
        <FieldError id="price-error" message={state.fieldErrors?.price} />
      </div>
      <div className="field">
        <label htmlFor="unit">Unit</label>
        <input id="unit" placeholder="e.g. 10 lb carton" maxLength={LIMITS.unit} required aria-invalid={Boolean(state.fieldErrors?.unit)} {...bind("unit")} />
        <FieldError id="unit-error" message={state.fieldErrors?.unit} />
      </div>
      <div className="field">
        <label htmlFor="stock">Stock</label>
        <input id="stock" inputMode="numeric" maxLength={6} required aria-invalid={Boolean(state.fieldErrors?.stock)} {...bind("stock")} />
        <FieldError id="stock-error" message={state.fieldErrors?.stock} />
      </div>
      {listing ? (
        <div className="field">
          <label htmlFor="active">Listing status</label>
          <select id="active" {...bind("active")}>
            <option value="yes">Visible to buyers</option>
            <option value="no">Hidden</option>
          </select>
        </div>
      ) : null}
      <button className="btn btn-forest btn-block" type="submit" disabled={pending}>{pending ? "Saving…" : listing ? "Save listing" : "Publish listing"}</button>
    </form>
  );
}

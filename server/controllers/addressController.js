import Address from "../models/Address.js";
import isId from "../utils/isId.js";

const MAX_ADDRESSES = 5;
const FIELDS = ["fullName", "phone", "line1", "line2", "city", "state", "postalCode"];

// Copy only the allowed text fields from the request body
const pickFields = (body) => {
  const data = {};
  for (const field of FIELDS) {
    if (body[field] !== undefined) {
      data[field] = typeof body[field] === "string" ? body[field].trim() : body[field];
    }
  }
  return data;
};

// Every field must be a string (blocks objects/arrays being sent as values)
const hasBadTypes = (data) =>
  Object.values(data).some((value) => typeof value !== "string");

// Make exactly one address the default for this user
const makeDefault = async (userId, addressId) => {
  await Address.updateMany({ user: userId, _id: { $ne: addressId } }, { isDefault: false });
  await Address.updateOne({ _id: addressId, user: userId }, { isDefault: true });
};

// GET /api/addresses
export const getAddresses = async (req, res, next) => {
  try {
    const addresses = await Address.find({ user: req.user._id }).sort({
      isDefault: -1,
      createdAt: -1,
    });
    res.status(200).json({ success: true, count: addresses.length, addresses });
  } catch (error) {
    next(error);
  }
};

// POST /api/addresses
export const createAddress = async (req, res, next) => {
  try {
    const data = pickFields(req.body || {});
    if (hasBadTypes(data)) {
      return res
        .status(400)
        .json({ success: false, message: "Address fields must be text" });
    }

    const count = await Address.countDocuments({ user: req.user._id });
    if (count >= MAX_ADDRESSES) {
      return res.status(400).json({
        success: false,
        message: `You can save up to ${MAX_ADDRESSES} addresses. Delete one first.`,
      });
    }

    // The first address a user saves becomes their default
    const wantsDefault = req.body?.isDefault === true || count === 0;
    const address = await Address.create({ ...data, user: req.user._id });
    if (wantsDefault) await makeDefault(req.user._id, address._id);

    const saved = await Address.findById(address._id);
    res.status(201).json({ success: true, address: saved });
  } catch (error) {
    next(error);
  }
};

// PUT /api/addresses/:id
export const updateAddress = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid address id" });
    }
    const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
    if (!address) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    const data = pickFields(req.body || {});
    if (hasBadTypes(data)) {
      return res
        .status(400)
        .json({ success: false, message: "Address fields must be text" });
    }

    address.set(data);
    await address.save();
    if (req.body?.isDefault === true) await makeDefault(req.user._id, address._id);

    const saved = await Address.findById(address._id);
    res.status(200).json({ success: true, address: saved });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/addresses/:id/default
export const setDefaultAddress = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid address id" });
    }
    const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
    if (!address) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }
    await makeDefault(req.user._id, address._id);
    const addresses = await Address.find({ user: req.user._id }).sort({
      isDefault: -1,
      createdAt: -1,
    });
    res.status(200).json({ success: true, count: addresses.length, addresses });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/addresses/:id
export const deleteAddress = async (req, res, next) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid address id" });
    }
    const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
    if (!address) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    const wasDefault = address.isDefault;
    await address.deleteOne();

    // If the default was deleted, promote the newest remaining address
    if (wasDefault) {
      const remaining = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 });
      if (remaining) await makeDefault(req.user._id, remaining._id);
    }

    res.status(200).json({ success: true, message: "Address deleted" });
  } catch (error) {
    next(error);
  }
};

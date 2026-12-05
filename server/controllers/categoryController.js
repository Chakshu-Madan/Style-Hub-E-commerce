import Category from "../models/Category.js";
import Product from "../models/Product.js";
import slugify from "../utils/slugify.js";

const readName = (req, res) => {
  const { name } = req.body || {};

  if (typeof name !== "string" || !name.trim()) {
    res
      .status(400)
      .json({ success: false, message: "Category name is required" });
    return null;
  }

  const slug = slugify(name);
  if (!slug) {
    res.status(400).json({
      success: false,
      message: "Category name must contain letters or numbers",
    });
    return null;
  }

  return { name: name.trim(), slug };
};

export const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res
      .status(200)
      .json({ success: true, count: categories.length, categories });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const data = readName(req, res);
    if (!data) return;

    const duplicate = await Category.findOne({ slug: data.slug });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "A category with this name already exists",
      });
    }

    const category = await Category.create(data);
    res.status(201).json({ success: true, category });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    }

    const data = readName(req, res);
    if (!data) return;

    const duplicate = await Category.findOne({
      slug: data.slug,
      _id: { $ne: category._id },
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "A category with this name already exists",
      });
    }

    category.name = data.name;
    category.slug = data.slug;
    await category.save();

    res.status(200).json({ success: true, category });
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    }

    const inUse = await Product.exists({ category: category._id });
    if (inUse) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete a category that still has products",
      });
    }

    await category.deleteOne();
    res.status(200).json({ success: true, message: "Category deleted" });
  } catch (error) {
    next(error);
  }
};

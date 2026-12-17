
import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

// GET ALL TASKS
router.get("/", async (req, res, next) => {
  try {
    const tasks = await Task.find({
      user: req.user._id
    }).sort({ createdAt: -1 });

    res.status(200).json({ tasks });
  } catch (error) {
    next(error);
  }
});

// CREATE TASK
router.post("/", async (req, res, next) => {
  try {
    const { title, description, dueDate, isCompleted } = req.body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        message: "Task title is required."
      });
    }

    if (title.trim().length > 100) {
      return res.status(400).json({
        message: "Title cannot exceed 100 characters."
      });
    }

    if (
      description !== undefined &&
      (typeof description !== "string" || description.length > 1000)
    ) {
      return res.status(400).json({
        message: "Invalid description."
      });
    }

    if (
      isCompleted !== undefined &&
      typeof isCompleted !== "boolean"
    ) {
      return res.status(400).json({
        message: "isCompleted must be true or false."
      });
    }

    if (
      dueDate !== undefined &&
      dueDate !== null &&
      dueDate !== "" &&
      Number.isNaN(Date.parse(dueDate))
    ) {
      return res.status(400).json({
        message: "Invalid due date."
      });
    }

    const task = await Task.create({
      title: title.trim(),
      description: description || "",
      dueDate: dueDate || null,
      isCompleted: isCompleted ?? false,
      user: req.user._id
    });

    res.status(201).json({
      message: "Task created successfully.",
      task
    });
  } catch (error) {
    next(error);
  }
});

// UPDATE TASK
router.patch("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid task ID."
      });
    }

    const allowedFields = [
      "title",
      "description",
      "dueDate",
      "isCompleted"
    ];

    const updates = req.body || {};
    const keys = Object.keys(updates);

    if (
      keys.length === 0 ||
      keys.some(key => !allowedFields.includes(key))
    ) {
      return res.status(400).json({
        message: "Provide valid fields to update."
      });
    }

    if (Object.hasOwn(updates, "title")) {
      if (
        typeof updates.title !== "string" ||
        !updates.title.trim() ||
        updates.title.trim().length > 100
      ) {
        return res.status(400).json({
          message: "Enter a valid task title."
        });
      }

      updates.title = updates.title.trim();
    }

    if (
      Object.hasOwn(updates, "description") &&
      (typeof updates.description !== "string" ||
       updates.description.length > 1000)
    ) {
      return res.status(400).json({
        message: "Invalid description."
      });
    }

    if (
      Object.hasOwn(updates, "isCompleted") &&
      typeof updates.isCompleted !== "boolean"
    ) {
      return res.status(400).json({
        message: "isCompleted must be true or false."
      });
    }

    if (
      Object.hasOwn(updates, "dueDate") &&
      updates.dueDate !== null &&
      updates.dueDate !== "" &&
      Number.isNaN(Date.parse(updates.dueDate))
    ) {
      return res.status(400).json({
        message: "Invalid due date."
      });
    }

    if (updates.dueDate === "") {
      updates.dueDate = null;
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: id,
        user: req.user._id
      },
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    if (!task) {
      return res.status(404).json({
        message: "Task not found."
      });
    }

    res.status(200).json({
      message: "Task updated successfully.",
      task
    });
  } catch (error) {
    next(error);
  }
});

// DELETE TASK
router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid task ID."
      });
    }

    const task = await Task.findOneAndDelete({
      _id: id,
      user: req.user._id
    });

    if (!task) {
      return res.status(404).json({
        message: "Task not found."
      });
    }

    res.status(200).json({
      message: "Task deleted successfully."
    });
  } catch (error) {
    next(error);
  }
});

export default router;

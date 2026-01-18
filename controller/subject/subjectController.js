const Subject = require("../../model/subject/subjectModel"); // Adjust path as needed

exports.getSubject = async (req, res) => {
  try {
    const subjects = await Subject.find({}).sort({ createdAt: 1 });
    if (!subjects) {
      return res
        .status(400)
        .json({ status: false, message: "subject not found" });
    }
    return res.status(200).json({ status: true, data: subjects });
  } catch (error) {
    console.error("Error fetching subjects:", error);   
    res.status(500).json({ message: "Server error" });
  }
};

exports.addSubject = async (req, res) => {
  try {
    const { name } = req.body;
    console.log("req.body-----", req.body);

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Subject name is required" });
    }

    // Check if subject already exists
    const existingSubject = await Subject.findOne({
      $or: [
        { name: name.trim().toUpperCase() },
        { value: name.trim().toLowerCase().replace(/\s+/g, "-") },
      ],
    });

    if (existingSubject) {
      return res.status(409).json({
        message: "Subject already exists",
        subject: existingSubject,
      });
    }

    const formattedName = name.trim().toUpperCase();
    const value = formattedName.toLowerCase().replace(/\s+/g, "-");

    const newSubject = new Subject({
      name: formattedName,
      value: value,
    });

    const savedSubject = await newSubject.save();
    res.status(201).json(savedSubject);
  } catch (error) {
    console.error("Error creating subject:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateSubject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Subject name is required" });
    }

    const formattedName = name.trim().toUpperCase();
    const value = formattedName.toLowerCase().replace(/\s+/g, "-");

    // Check if new name conflicts with existing subject (excluding current one)
    const existingSubject = await Subject.findOne({
      $or: [{ name: formattedName }, { value: value }],
      _id: { $ne: id },
    });

    if (existingSubject) {
      return res.status(409).json({
        message: "Subject name already exists",
        subject: existingSubject,
      });
    }

    const updatedSubject = await Subject.findByIdAndUpdate(
      id,
      {
        name: formattedName,
        value: value,
        updatedAt: Date.now(),
      },
      { new: true }
    );

    if (!updatedSubject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    res.json(updatedSubject);
  } catch (error) {
    console.error("Error updating subject:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteSubject = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedSubject = await Subject.findByIdAndDelete(id);

    if (!deletedSubject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    res.json({
      message: "Subject deleted successfully",
      subject: deletedSubject,
    });
  } catch (error) {
    console.error("Error deleting subject:", error);
    res.status(500).json({ message: "Server error" });
  }
};

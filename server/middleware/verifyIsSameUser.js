const verifyIsSameUser = (req, res, next) => {
  const userId = String(req.user._id || req.user.id);
  const paramId = String(req.params.id);

  if (userId !== paramId) {
    return res.status(403).json({
      success: false,
      message: "Access denied. You can only access your own data."
    });
  }

  next();
};

export default verifyIsSameUser;

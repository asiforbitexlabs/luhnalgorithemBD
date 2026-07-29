import mongoose, { Schema, Model, HydratedDocument } from "mongoose";
import bcrypt from "bcryptjs";

// Define the User document structure
export interface IUser {
  name: string;
  email: string;
  password?: string;
}

// Define the User document methods
export interface IUserMethods {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

// Define the UserDocument type for convenience
export type UserDocument = HydratedDocument<IUser, IUserMethods>;

// Create schema with IUser and IUserMethods
const userSchema = new Schema<IUser, {}, IUserMethods>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters long"],
      select: false, // Don't return password by default
    },
  },
  {
    timestamps: true,
  }
);

// Hash the password before saving
userSchema.pre("save", async function (this: UserDocument) {
  if (!this.isModified("password")) {
    return;
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password!, salt);
  } catch (error: any) {
    throw error;
  }
});

// Compare password method
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password || "");
};

// Create the model using the document interface and method interface
const User = mongoose.model<IUser, Model<IUser, {}, IUserMethods>>("User", userSchema);

export default User;

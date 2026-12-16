-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `clerkId` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `imageUrl` TEXT NULL,
    `role` ENUM('ADMIN', 'ADVOCATE', 'CLIENT') NOT NULL DEFAULT 'CLIENT',
    `accountStatus` ENUM('ACTIVE', 'SUSPENDED', 'DEACTIVATED') NOT NULL DEFAULT 'ACTIVE',
    `onboardingCompleted` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_clerkId_key`(`clerkId`),
    UNIQUE INDEX `User_email_key`(`email`),
    INDEX `User_role_accountStatus_idx`(`role`, `accountStatus`),
    INDEX `User_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AdvocateProfile` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `barCouncilNumber` VARCHAR(191) NOT NULL,
    `practiceArea` VARCHAR(191) NOT NULL,
    `experience` INTEGER NOT NULL,
    `contactInformation` VARCHAR(191) NOT NULL,
    `officeAddress` TEXT NULL,
    `approvalStatus` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `approvedAt` DATETIME(3) NULL,
    `approvedBy` VARCHAR(191) NULL,
    `rejectionReason` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AdvocateProfile_userId_key`(`userId`),
    UNIQUE INDEX `AdvocateProfile_barCouncilNumber_key`(`barCouncilNumber`),
    INDEX `AdvocateProfile_approvalStatus_idx`(`approvalStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ClientProfile` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `contactInformation` VARCHAR(191) NOT NULL,
    `address` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ClientProfile_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ClientContact` (
    `id` VARCHAR(191) NOT NULL,
    `advocateId` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `address` TEXT NULL,
    `notes` TEXT NULL,
    `linkedUserId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ClientContact_advocateId_idx`(`advocateId`),
    INDEX `ClientContact_linkedUserId_idx`(`linkedUserId`),
    UNIQUE INDEX `ClientContact_advocateId_email_key`(`advocateId`, `email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Case` (
    `id` VARCHAR(191) NOT NULL,
    `caseCode` VARCHAR(191) NOT NULL,
    `officialCaseNumber` VARCHAR(191) NULL,
    `title` VARCHAR(191) NOT NULL,
    `caseType` ENUM('CIVIL', 'CRIMINAL', 'FAMILY', 'PROPERTY', 'CORPORATE', 'CONSUMER', 'LABOUR', 'OTHER') NOT NULL,
    `description` TEXT NOT NULL,
    `courtName` VARCHAR(191) NOT NULL,
    `jurisdiction` VARCHAR(191) NULL,
    `filingDate` DATETIME(3) NULL,
    `status` ENUM('DRAFT', 'ACTIVE', 'PENDING', 'ON_HOLD', 'CLOSED', 'ARCHIVED') NOT NULL DEFAULT 'ACTIVE',
    `priority` ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') NOT NULL DEFAULT 'MEDIUM',
    `advocateId` VARCHAR(191) NOT NULL,
    `opposingParty` VARCHAR(191) NULL,
    `notesEncrypted` LONGTEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Case_caseCode_key`(`caseCode`),
    INDEX `Case_advocateId_status_idx`(`advocateId`, `status`),
    INDEX `Case_advocateId_caseType_idx`(`advocateId`, `caseType`),
    INDEX `Case_filingDate_idx`(`filingDate`),
    INDEX `Case_createdAt_idx`(`createdAt`),
    FULLTEXT INDEX `Case_title_officialCaseNumber_description_courtName_idx`(`title`, `officialCaseNumber`, `description`, `courtName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CaseClient` (
    `id` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NOT NULL,
    `clientUserId` VARCHAR(191) NOT NULL,
    `assignedBy` VARCHAR(191) NOT NULL,
    `assignedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CaseClient_clientUserId_idx`(`clientUserId`),
    INDEX `CaseClient_caseId_idx`(`caseId`),
    UNIQUE INDEX `CaseClient_caseId_clientUserId_key`(`caseId`, `clientUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Document` (
    `id` VARCHAR(191) NOT NULL,
    `documentCode` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NOT NULL,
    `uploadedBy` VARCHAR(191) NOT NULL,
    `originalFileName` VARCHAR(191) NOT NULL,
    `storagePath` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `fileSize` INTEGER NOT NULL,
    `category` ENUM('COURT_ORDER', 'JUDGMENT', 'PETITION', 'FIR', 'AFFIDAVIT', 'AGREEMENT', 'LEGAL_NOTICE', 'EVIDENCE', 'BAIL_APPLICATION', 'OTHER') NOT NULL DEFAULT 'OTHER',
    `processingStatus` ENUM('UPLOADED', 'EXTRACTING', 'EXTRACTED', 'ANALYZING', 'REVIEW_REQUIRED', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'UPLOADED',
    `pageCount` INTEGER NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Document_documentCode_key`(`documentCode`),
    UNIQUE INDEX `Document_storagePath_key`(`storagePath`),
    INDEX `Document_caseId_deletedAt_idx`(`caseId`, `deletedAt`),
    INDEX `Document_uploadedBy_idx`(`uploadedBy`),
    INDEX `Document_processingStatus_idx`(`processingStatus`),
    INDEX `Document_category_idx`(`category`),
    FULLTEXT INDEX `Document_originalFileName_idx`(`originalFileName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DocumentShare` (
    `id` VARCHAR(191) NOT NULL,
    `documentId` VARCHAR(191) NOT NULL,
    `clientUserId` VARCHAR(191) NOT NULL,
    `sharedBy` VARCHAR(191) NOT NULL,
    `canDownload` BOOLEAN NOT NULL DEFAULT true,
    `shareSummary` BOOLEAN NOT NULL DEFAULT false,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `DocumentShare_clientUserId_revokedAt_idx`(`clientUserId`, `revokedAt`),
    INDEX `DocumentShare_documentId_revokedAt_idx`(`documentId`, `revokedAt`),
    UNIQUE INDEX `DocumentShare_documentId_clientUserId_key`(`documentId`, `clientUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DocumentAnalysis` (
    `id` VARCHAR(191) NOT NULL,
    `documentId` VARCHAR(191) NOT NULL,
    `extractedTextEncrypted` LONGTEXT NULL,
    `summary` TEXT NULL,
    `structuredAnalysis` JSON NULL,
    `advocateEditedAnalysis` JSON NULL,
    `processingStatus` ENUM('UPLOADED', 'EXTRACTING', 'EXTRACTED', 'ANALYZING', 'REVIEW_REQUIRED', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'UPLOADED',
    `verificationStatus` ENUM('UNVERIFIED', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'UNVERIFIED',
    `reviewedBy` VARCHAR(191) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `verificationNotes` TEXT NULL,
    `modelIdentifier` VARCHAR(191) NULL,
    `promptVersion` VARCHAR(191) NULL,
    `errorCode` VARCHAR(191) NULL,
    `errorMessage` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `DocumentAnalysis_documentId_key`(`documentId`),
    INDEX `DocumentAnalysis_verificationStatus_idx`(`verificationStatus`),
    INDEX `DocumentAnalysis_processingStatus_idx`(`processingStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Hearing` (
    `id` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NOT NULL,
    `createdBy` VARCHAR(191) NOT NULL,
    `courtName` VARCHAR(191) NOT NULL,
    `hearingDate` DATETIME(3) NOT NULL,
    `hearingTime` VARCHAR(191) NULL,
    `purpose` VARCHAR(191) NOT NULL,
    `notesEncrypted` LONGTEXT NULL,
    `status` ENUM('SCHEDULED', 'COMPLETED', 'ADJOURNED', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
    `visibleToClient` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Hearing_caseId_hearingDate_idx`(`caseId`, `hearingDate`),
    INDEX `Hearing_hearingDate_status_idx`(`hearingDate`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TimelineEvent` (
    `id` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NOT NULL,
    `createdBy` VARCHAR(191) NOT NULL,
    `sourceDocumentId` VARCHAR(191) NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NOT NULL,
    `eventDate` DATETIME(3) NOT NULL,
    `category` ENUM('FILING', 'HEARING', 'ORDER', 'DOCUMENT', 'DEADLINE', 'EVIDENCE', 'GENERAL') NOT NULL DEFAULT 'GENERAL',
    `sourceType` ENUM('MANUAL', 'AI_APPROVED') NOT NULL DEFAULT 'MANUAL',
    `visibleToClient` BOOLEAN NOT NULL DEFAULT false,
    `sourceReference` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `TimelineEvent_caseId_eventDate_idx`(`caseId`, `eventDate`),
    INDEX `TimelineEvent_caseId_visibleToClient_idx`(`caseId`, `visibleToClient`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Reminder` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NULL,
    `hearingId` VARCHAR(191) NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `reminderType` ENUM('HEARING', 'DOCUMENT_SUBMISSION', 'DEADLINE', 'FOLLOW_UP') NOT NULL DEFAULT 'DEADLINE',
    `dueDate` DATETIME(3) NOT NULL,
    `offsetDays` INTEGER NOT NULL DEFAULT 1,
    `isCompleted` BOOLEAN NOT NULL DEFAULT false,
    `completedAt` DATETIME(3) NULL,
    `notifiedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Reminder_userId_isCompleted_dueDate_idx`(`userId`, `isCompleted`, `dueDate`),
    INDEX `Reminder_dueDate_notifiedAt_idx`(`dueDate`, `notifiedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Notification` (
    `id` VARCHAR(191) NOT NULL,
    `recipientId` VARCHAR(191) NOT NULL,
    `type` ENUM('HEARING_REMINDER', 'DEADLINE_REMINDER', 'DOCUMENT_SHARED', 'ANALYSIS_READY', 'CASE_UPDATE', 'ACCOUNT_APPROVAL', 'INVITATION', 'SYSTEM') NOT NULL DEFAULT 'SYSTEM',
    `title` VARCHAR(191) NOT NULL,
    `message` TEXT NOT NULL,
    `targetUrl` VARCHAR(191) NULL,
    `isRead` BOOLEAN NOT NULL DEFAULT false,
    `readAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Notification_recipientId_isRead_createdAt_idx`(`recipientId`, `isRead`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Invitation` (
    `id` VARCHAR(191) NOT NULL,
    `advocateId` VARCHAR(191) NOT NULL,
    `clientContactId` VARCHAR(191) NULL,
    `caseId` VARCHAR(191) NULL,
    `email` VARCHAR(191) NOT NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `status` ENUM('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED') NOT NULL DEFAULT 'PENDING',
    `expiresAt` DATETIME(3) NOT NULL,
    `acceptedByUserId` VARCHAR(191) NULL,
    `acceptedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Invitation_tokenHash_key`(`tokenHash`),
    INDEX `Invitation_advocateId_status_idx`(`advocateId`, `status`),
    INDEX `Invitation_email_status_idx`(`email`, `status`),
    INDEX `Invitation_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `resourceType` VARCHAR(191) NOT NULL,
    `resourceId` VARCHAR(191) NULL,
    `metadata` JSON NULL,
    `ipAddress` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditLog_actorId_createdAt_idx`(`actorId`, `createdAt`),
    INDEX `AuditLog_resourceType_resourceId_idx`(`resourceType`, `resourceId`),
    INDEX `AuditLog_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CaseSearchIndex` (
    `id` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NOT NULL,
    `documentId` VARCHAR(191) NULL,
    `advocateId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `caseNumber` VARCHAR(191) NULL,
    `courtName` VARCHAR(191) NULL,
    `caseType` VARCHAR(191) NOT NULL,
    `caseStatus` VARCHAR(191) NOT NULL,
    `documentCategory` VARCHAR(191) NULL,
    `approvedSummary` TEXT NULL,
    `legalSections` TEXT NULL,
    `searchableContent` LONGTEXT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `CaseSearchIndex_documentId_key`(`documentId`),
    INDEX `CaseSearchIndex_advocateId_idx`(`advocateId`),
    INDEX `CaseSearchIndex_caseId_idx`(`caseId`),
    FULLTEXT INDEX `CaseSearchIndex_title_caseNumber_courtName_approvedSummary_l_idx`(`title`, `caseNumber`, `courtName`, `approvedSummary`, `legalSections`, `searchableContent`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PlatformSetting` (
    `key` VARCHAR(191) NOT NULL,
    `value` TEXT NOT NULL,
    `updatedBy` VARCHAR(191) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AdvocateProfile` ADD CONSTRAINT `AdvocateProfile_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ClientProfile` ADD CONSTRAINT `ClientProfile_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ClientContact` ADD CONSTRAINT `ClientContact_advocateId_fkey` FOREIGN KEY (`advocateId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ClientContact` ADD CONSTRAINT `ClientContact_linkedUserId_fkey` FOREIGN KEY (`linkedUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Case` ADD CONSTRAINT `Case_advocateId_fkey` FOREIGN KEY (`advocateId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CaseClient` ADD CONSTRAINT `CaseClient_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `Case`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CaseClient` ADD CONSTRAINT `CaseClient_clientUserId_fkey` FOREIGN KEY (`clientUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CaseClient` ADD CONSTRAINT `CaseClient_assignedBy_fkey` FOREIGN KEY (`assignedBy`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Document` ADD CONSTRAINT `Document_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `Case`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Document` ADD CONSTRAINT `Document_uploadedBy_fkey` FOREIGN KEY (`uploadedBy`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DocumentShare` ADD CONSTRAINT `DocumentShare_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `Document`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DocumentShare` ADD CONSTRAINT `DocumentShare_clientUserId_fkey` FOREIGN KEY (`clientUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DocumentShare` ADD CONSTRAINT `DocumentShare_sharedBy_fkey` FOREIGN KEY (`sharedBy`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DocumentAnalysis` ADD CONSTRAINT `DocumentAnalysis_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `Document`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DocumentAnalysis` ADD CONSTRAINT `DocumentAnalysis_reviewedBy_fkey` FOREIGN KEY (`reviewedBy`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Hearing` ADD CONSTRAINT `Hearing_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `Case`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Hearing` ADD CONSTRAINT `Hearing_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TimelineEvent` ADD CONSTRAINT `TimelineEvent_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `Case`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TimelineEvent` ADD CONSTRAINT `TimelineEvent_createdBy_fkey` FOREIGN KEY (`createdBy`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TimelineEvent` ADD CONSTRAINT `TimelineEvent_sourceDocumentId_fkey` FOREIGN KEY (`sourceDocumentId`) REFERENCES `Document`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reminder` ADD CONSTRAINT `Reminder_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reminder` ADD CONSTRAINT `Reminder_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `Case`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reminder` ADD CONSTRAINT `Reminder_hearingId_fkey` FOREIGN KEY (`hearingId`) REFERENCES `Hearing`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_recipientId_fkey` FOREIGN KEY (`recipientId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invitation` ADD CONSTRAINT `Invitation_advocateId_fkey` FOREIGN KEY (`advocateId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invitation` ADD CONSTRAINT `Invitation_clientContactId_fkey` FOREIGN KEY (`clientContactId`) REFERENCES `ClientContact`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invitation` ADD CONSTRAINT `Invitation_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `Case`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invitation` ADD CONSTRAINT `Invitation_acceptedByUserId_fkey` FOREIGN KEY (`acceptedByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CaseSearchIndex` ADD CONSTRAINT `CaseSearchIndex_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `Case`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CaseSearchIndex` ADD CONSTRAINT `CaseSearchIndex_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `Document`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

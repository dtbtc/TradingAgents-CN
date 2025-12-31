CREATE TABLE `apiConfigs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`deepseekKey` varchar(255),
	`deepseekUrl` varchar(255) DEFAULT 'https://api.deepseek.com',
	`dashscopeKey` varchar(255),
	`tushareToken` varchar(255),
	`akshareEnabled` int DEFAULT 1,
	`baostockEnabled` int DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `apiConfigs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `stockAnalyses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`stockCode` varchar(20) NOT NULL,
	`market` varchar(10) NOT NULL,
	`sentiment` varchar(20),
	`confidence` varchar(10),
	`recommendation` varchar(20),
	`riskLevel` varchar(20),
	`analysisDetails` text,
	`llmProvider` varchar(20),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `stockAnalyses_id` PRIMARY KEY(`id`)
);
